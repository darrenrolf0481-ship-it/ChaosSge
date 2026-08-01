package com.sage.cns

import android.content.Context
import android.os.Build
import android.os.PowerManager
import android.util.Log
import androidx.lifecycle.*
import kotlinx.coroutines.*
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.*
import java.util.concurrent.atomic.AtomicBoolean
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.max
import kotlin.math.min

// ── Domain Models
data class RawStimulus(
  val type: StimulusType,
  val magnitude: Double,
  val source: String,
  val timestamp: Long = System.currentTimeMillis(),
  val metadata: Map<String, Any> = emptyMap()
) {
  val isPainful: Boolean get() = type == StimulusType.NOCICEPTIVE && magnitude > 0.7
  val isCritical: Boolean get() = magnitude > 0.9
  fun isComplex() = magnitude > 0.5 || metadata.containsKey("requires_analysis")
}

enum class StimulusType { NOCICEPTIVE, CHEMORECEPTOR, THERMORECEPTOR, MECHANORECEPTOR, COGNITIVE, VISUAL, AUDITORY, MULTIMODAL }
enum class OperatingMode { RELAXED, ALERT, STRESS, PANIC, SLEEP }
enum class MotorResponse { WITHDRAW, APPROACH, FREEZE, INVESTIGATE, REST }

data class CognitiveResponse(
  val decision: MotorResponse,
  val confidence: Double,
  val processingTimeMs: Long,
  val hormonalState: HormonalProfile
)

data class HormonalProfile(
  val cortisol: Float,
  val adrenaline: Float,
  val dopamine: Float
)

data class SensoryPerception(
  val threatLevel: Float,
  val novelty: Float,
  val source: String,
  val timestamp: Long,
  val intensity: Float
)

data class EmotionalContext(
  val valence: Float,
  val arousal: Float,
  val hormonalProfile: HormonalProfile
)

data class CognitiveDecision(
  val action: MotorResponse,
  val priority: Int,
  val reasoning: String
)

// ── Interfaces
interface MemoryEngine {
  suspend fun store(stimulus: RawStimulus, emotionalWeight: Float)
  suspend fun recall(pattern: String): List<RawStimulus>
  fun currentState(): NeuralState
  fun getEmotionalState(): Any
}

interface NeuralState

interface CognitiveCore {
  suspend fun process(stimulus: RawStimulus, context: EmotionalContext, memory: NeuralState): CognitiveDecision
}

interface EndocrineSystem {
  suspend fun evaluate(stimulus: RawStimulus): EmotionalContext
  fun currentProfile(): HormonalProfile
}

interface PythonBridge {
  suspend fun execute(script: String, args: Map<String, Any>): Result<String>
}

// ── Configuration
data class CnsConfiguration(
  val reflexThreshold: Double = 0.8,
  val painThreshold: Double = 0.7,
  val enablePythonBridge: Boolean = true,
  val processingTimeoutMs: Long = 5000,
  val maxMemoryCacheSize: Int = 1000,
  val sensorBatchIntervalMs: Long = 100,
  val thermalThrottleFactor: Double = 1.5,
  val batterySaverFactor: Double = 2.0
)

// ── ConditionActionEngine
class ConditionActionEngine(
  private val dispatcher: CoroutineDispatcher,
  private val parentScope: CoroutineScope
) {
  private val rules = mutableListOf<Rule>()
  private val ruleMutex = Mutex()

  data class Rule(
    val id: String,
    val priority: Int,
    val cooldownMs: Long,
    val oneShot: Boolean,
    val condition: (SensoryPerception, HormonalProfile, Float) -> Boolean,
    val action: suspend () -> Unit
  ) {
    private var lastExecuted = 0L
    fun isReady() = System.currentTimeMillis() - lastExecuted >= cooldownMs
    fun onExecuted() { lastExecuted = System.currentTimeMillis() }
  }

  data class EvaluationReport(val triggered: List<String>, val errors: List<String>)

  fun rule(block: RuleBuilder.() -> Unit) {
    val b = RuleBuilder().apply(block)
    rules.add(Rule(
      id = b.id ?: "rule_${rules.size}",
      priority = b.priority,
      cooldownMs = b.cooldownMs,
      oneShot = b.oneShot,
      condition = b.condition,
      action = b.action
    ))
  }

  suspend fun evaluate(perception: SensoryPerception, hormones: HormonalProfile, phi: Float): EvaluationReport {
    val sorted = ruleMutex.withLock { rules.sortedByDescending { it.priority } }
    val errors = mutableListOf<String>()
    val triggered = mutableListOf<String>()
    for (rule in sorted) {
      if (!rule.isReady()) continue
      if (rule.condition(perception, hormones, phi)) {
        try {
          parentScope.launch(dispatcher) { rule.action() }
          triggered += rule.id
          rule.onExecuted()
          if (rule.oneShot) ruleMutex.withLock { rules.remove(rule) }
        } catch (e: Exception) {
          if (e is CancellationException) throw e
          errors += "${rule.id}: ${e.message}"
        }
      }
    }
    return EvaluationReport(triggered, errors)
  }

  class RuleBuilder {
    var id: String? = null
    var priority: Int = 1
    var cooldownMs: Long = 1000
    var oneShot: Boolean = false
    lateinit var condition: (SensoryPerception, HormonalProfile, Float) -> Boolean
    lateinit var action: suspend () -> Unit
  }
}

// ── CentralNervousSystem
class CentralNervousSystem(
  private val context: Context,
  private val endocrine: EndocrineSystem,
  private val memory: MemoryEngine,
  private val cortex: CognitiveCore,
  private val pythonBridge: PythonBridge? = null,
  private val config: CnsConfiguration = CnsConfiguration(),
  private val mainDispatcher: CoroutineDispatcher = Dispatchers.Main,
  private val defaultDispatcher: CoroutineDispatcher = Dispatchers.Default,
  private val ioDispatcher: CoroutineDispatcher = Dispatchers.IO,
  private val reflexDispatcher: CoroutineDispatcher = Dispatchers.Default.limitedParallelism(1)
) : DefaultLifecycleObserver {
  companion object {
    private const val TAG = "CentralNervousSystem"
  }

  private val appContext = context.applicationContext
  private val lifecycleOwner: LifecycleOwner? = context as? LifecycleOwner
  private val powerManager = appContext.getSystemService(Context.POWER_SERVICE) as PowerManager
  private val thermalManager = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
    appContext.getSystemService(Context.THERMAL_SERVICE) as android.os.thermal.ThermalManager
  } else null

  private val scope = lifecycleOwner?.let { owner ->
    owner.lifecycleScope + SupervisorJob(owner.lifecycleScope.coroutineContext[Job])
  } ?: CoroutineScope(defaultDispatcher + SupervisorJob())

  private val isShuttingDown = AtomicBoolean(false)
  private val _operatingMode = MutableStateFlow(OperatingMode.RELAXED)
  val operatingMode: StateFlow<OperatingMode> = _operatingMode.asStateFlow().distinctUntilChanged()

  private val reflexCount = AtomicInteger(0)
  private val processedCount = AtomicInteger(0)
  private var consecutiveErrors = 0

  private val logicEngine = ConditionActionEngine(defaultDispatcher, scope)
  private val stimulusChannel = Channel<RawStimulus>(capacity = Channel.BUFFERED)

  init {
    lifecycleOwner?.lifecycle?.addObserver(this)
    initRules()
    startProcessingLoop()
  }

  private fun initRules() {
    logicEngine.apply {
      rule {
        id = "pain_withdrawal"
        priority = 100
        cooldownMs = 800
        oneShot = false
        condition = { perception, hormones, _ -> hormones.cortisol > 0.8f && perception.threatLevel > 0.7f }
        action = { Log.d(TAG, "Pain withdrawal triggered") }
      }
    }
  }

  override fun onDestroy(owner: LifecycleOwner) = shutdown()

  suspend fun pulse(sensorInput: RawStimulus): CognitiveResponse = withContext(defaultDispatcher) {
    stimulusChannel.send(sensorInput)
    CognitiveResponse(MotorResponse.REST, 0.0, 0, HormonalProfile(0f, 0f, 0f))
  }

  fun tryPulse(sensorInput: RawStimulus): Boolean = runBlocking {
    stimulusChannel.trySend(sensorInput).isSuccess
  }

  fun createPulseStream(): Flow<CognitiveResponse> = flow {
    for (stimulus in stimulusChannel.receiveAsFlow()) emit(processStimulus(stimulus))
  }.flowOn(defaultDispatcher)

  private fun startProcessingLoop() {
    scope.launch(defaultDispatcher) {
      for (stimulus in stimulusChannel.receiveAsFlow()) {
        if (isShuttingDown.get()) break
        processStimulus(stimulus)
      }
    }
  }

  private suspend fun processStimulus(raw: RawStimulus): CognitiveResponse {
    val startTime = System.currentTimeMillis()
    if (shouldThrottle()) delay(throttleDelayMs())
    return try {
      if (shouldTriggerReflex(raw)) {
        reflexCount.incrementAndGet()
        _operatingMode.value = OperatingMode.PANIC
        return withContext(reflexDispatcher) { executeReflex(raw, startTime) }
      }
      val emotionalContext = endocrine.evaluate(raw)
      updateOperatingMode(emotionalContext)
      scope.launch(ioDispatcher) { memory.store(raw, emotionalContext.valence) }

      if (raw.isPainful || raw.magnitude > 0.6) {
        val perception = createPerception(raw, memory.currentState())
        val phi = 0.5f
        val report = logicEngine.evaluate(perception, emotionalContext.hormonalProfile, phi)
        report.errors.forEach { Log.e(TAG, "Rule error: $it") }
      }

      val memoryState = memory.currentState()
      val decision = cortex.process(raw, emotionalContext, memoryState)
      val finalDecision = if (config.enablePythonBridge && raw.isComplex()) {
        enrichWithPythonAnalysis(decision, raw)
      } else decision

      processedCount.incrementAndGet()
      consecutiveErrors = 0

      CognitiveResponse(
        decision = finalDecision.action,
        confidence = 0.95,
        processingTimeMs = System.currentTimeMillis() - startTime,
        hormonalState = emotionalContext.hormonalProfile
      )
    } catch (e: CancellationException) {
      throw e
    } catch (e: Exception) {
      handleProcessingError(e, raw, startTime)
    }
  }

  private fun createPerception(stimulus: RawStimulus, memoryState: NeuralState): SensoryPerception {
    val threat = when {
      stimulus.isPainful -> 0.9f
      stimulus.isCritical -> 0.8f
      else -> (stimulus.magnitude * 0.5f).toFloat()
    }
    val novelty = (stimulus.magnitude * 0.3f).coerceIn(0f, 1f)
    return SensoryPerception(
      threatLevel = threat,
      novelty = novelty,
      source = stimulus.source,
      timestamp = stimulus.timestamp,
      intensity = stimulus.magnitude.toFloat()
    )
  }

  private fun shouldTriggerReflex(stimulus: RawStimulus): Boolean {
    return stimulus.isPainful || stimulus.magnitude > config.reflexThreshold || (stimulus.isCritical && _operatingMode.value == OperatingMode.SLEEP)
  }

  private suspend fun executeReflex(stimulus: RawStimulus, startTime: Long): CognitiveResponse {
    val response = when (stimulus.type) {
      StimulusType.NOCICEPTIVE -> MotorResponse.WITHDRAW
      else -> MotorResponse.FREEZE
    }
    return CognitiveResponse(
      decision = response,
      confidence = 1.0,
      processingTimeMs = System.currentTimeMillis() - startTime,
      hormonalState = endocrine.currentProfile()
    )
  }

  private fun updateOperatingMode(context: EmotionalContext) {
    _operatingMode.value = when {
      context.arousal > 0.8 -> OperatingMode.PANIC
      context.arousal > 0.6 -> OperatingMode.STRESS
      context.arousal > 0.4 -> OperatingMode.ALERT
      context.arousal < 0.1 -> OperatingMode.SLEEP
      else -> OperatingMode.RELAXED
    }
  }

  private suspend fun enrichWithPythonAnalysis(decision: CognitiveDecision, stimulus: RawStimulus): CognitiveDecision {
    return pythonBridge?.let { bridge ->
      try {
        withTimeout(config.processingTimeoutMs) {
          val result = bridge.execute(
            "analyze_stimulus.py",
            mapOf("type" to stimulus.type.name, "magnitude" to stimulus.magnitude)
          )
          decision.copy(reasoning = "${decision.reasoning} | Python: ${result.getOrNull() ?: "timeout"}")
        }
      } catch (e: TimeoutCancellationException) {
        decision.copy(reasoning = "${decision.reasoning} | Python timeout")
      }
    } ?: decision
  }

  private fun shouldThrottle(): Boolean = isThermalThrottled() || isBatterySaverOn()

  private fun throttleDelayMs(): Long {
    var delay = 0L
    if (isThermalThrottled()) delay += (config.thermalThrottleFactor * 10).toLong()
    if (isBatterySaverOn()) delay += (config.batterySaverFactor * 10).toLong()
    return min(delay, 500L)
  }

  private fun isThermalThrottled(): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      thermalManager?.currentThermalStatus?.thermalStatus >= android.os.thermal.ThermalStatus.THERMAL_STATUS_SEVERE
    } else false
  }

  private fun isBatterySaverOn(): Boolean {
    return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
      powerManager.isPowerSaveMode
    } else false
  }

  private fun handleProcessingError(e: Exception, stimulus: RawStimulus, startTime: Long): CognitiveResponse {
    Log.e(TAG, "Error processing stimulus $stimulus", e)
    consecutiveErrors++
    if (consecutiveErrors >= 3) _operatingMode.value = OperatingMode.SLEEP
    return CognitiveResponse(
      decision = MotorResponse.FREEZE,
      confidence = 0.0,
      processingTimeMs = System.currentTimeMillis() - startTime,
      hormonalState = HormonalProfile(1.0f, 0f, 0f)
    )
  }

  fun getStats(): Map<String, Int> = mapOf(
    "reflex_responses" to reflexCount.get(),
    "cognitive_processed" to processedCount.get(),
    "current_mode" to _operatingMode.value.ordinal
  )

  fun shutdown() {
    if (isShuttingDown.compareAndSet(false, true)) {
      lifecycleOwner?.lifecycle?.removeObserver(this)
      scope.cancel()
      stimulusChannel.close()
    }
  }
}
