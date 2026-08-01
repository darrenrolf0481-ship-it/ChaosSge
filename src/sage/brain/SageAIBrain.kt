package com.sage.brain

import android.content.Context
import android.os.Build
import android.os.PowerManager
import android.util.Log
import androidx.lifecycle.*
import com.sage.cns.*
import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.*
import java.util.concurrent.atomic.AtomicBoolean
import java.io.Closeable

class SageAIBrain(
  private val context: Context,
  private val personality: PersonalityProfile = PersonalityProfile.SAGE_DEFAULT,
  private val neurochemistry: NeuroChemicalEnvironment = NeuroChemicalEnvironment(),
  private val memoryEngine: Damn1MemoryEngine = Damn1MemoryEngine(),
  private val mainDispatcher: CoroutineDispatcher = Dispatchers.Main,
  private val defaultDispatcher: CoroutineDispatcher = Dispatchers.Default,
  private val ioDispatcher: CoroutineDispatcher = Dispatchers.IO
) : DefaultLifecycleObserver, Closeable {
  companion object {
    private const val TAG = "SageAIBrain"
    private const val HOUSEKEEPING_INTERVAL_MS = 500L
    private const val MAX_CONSECUTIVE_ERRORS = 3
    private const val STIMULUS_BUFFER_CAPACITY = 256
  }

  private val appContext = context.applicationContext
  private val lifecycleOwner: LifecycleOwner? = context as? LifecycleOwner
  private val powerManager = appContext.getSystemService(Context.POWER_SERVICE) as PowerManager

  private val scope = lifecycleOwner?.let { owner ->
    owner.lifecycleScope + SupervisorJob(owner.lifecycleScope.coroutineContext[Job])
  } ?: CoroutineScope(defaultDispatcher + SupervisorJob())

  private val isShuttingDown = AtomicBoolean(false)
  private var consecutiveErrors = 0

  private val _brainState = MutableStateFlow(BrainState.AWAKE)
  val brainState: StateFlow<BrainState> = _brainState.asStateFlow().distinctUntilChanged()

  private val _cognitiveLoad = MutableStateFlow(0.0f)
  val cognitiveLoad: StateFlow<Float> = _cognitiveLoad.asStateFlow().distinctUntilChanged()

  private val cns: CentralNervousSystem
  private val sparkCore = SparkCore()
  private val plasticity = NeuroPlasticityManager(memoryEngine)
  private val circadian = CircadianRhythm()
  private val thalamus = Thalamus(neurochemistry)
  private val spinalCord = SpinalCord(neurochemistry)
  private val sageMemorySystem = SageMemorySystem(context, personality, neurochemistry)
  private val voiceEngine = VoiceOutputEngine(context)
  private val dreamEngine = DreamEngine(sageMemorySystem, personality, voiceEngine)

  private val stimulusQueue = MutableSharedFlow<RawStimulus>(
    extraBufferCapacity = STIMULUS_BUFFER_CAPACITY,
    onBufferOverflow = BufferOverflow.SUSPEND
  )

  init {
    lifecycleOwner?.lifecycle?.addObserver(this)
    cns = CentralNervousSystem(
      context = context,
      endocrine = SageEndocrineAdapter(neurochemistry),
      memory = memoryEngine,
      cortex = SageCognitiveCoreAdapter(sparkCore, personality, memoryEngine),
      pythonBridge = null
    )
    startCognitiveLoop()
    startHomeostasisLoop()
  }

  override fun onDestroy(owner: LifecycleOwner) = close()

  override fun close() {
    if (isShuttingDown.compareAndSet(false, true)) {
      lifecycleOwner?.lifecycle?.removeObserver(this)
      scope.cancel()
      cns.shutdown()
      memoryEngine.close()
      neurochemistry.shutdown()
      voiceEngine.shutdown()
    }
  }

  suspend fun perceive(stimulus: RawStimulus): Boolean {
    if (_brainState.value != BrainState.AWAKE) return false
    stimulusQueue.emit(stimulus)
    cns.pulse(stimulus)
    return true
  }

  fun tryPerceive(stimulus: RawStimulus): Boolean {
    return if (_brainState.value == BrainState.AWAKE) {
      stimulusQueue.tryEmit(stimulus)
      cns.tryPulse(stimulus)
    } else false
  }

  suspend fun forceSleep() = transitionState(BrainState.SLEEPING)
  suspend fun forceWake() = wakeUp()

  private fun startCognitiveLoop() {
    scope.launch(defaultDispatcher) {
      val tickerFlow = flow {
        while (isActive) {
          delay(HOUSEKEEPING_INTERVAL_MS)
          emit(Unit)
        }
      }
      stimulusQueue
        .onStart { emitAll(tickerFlow.map { null }) }
        .collect { item ->
          if (item == null) {
            runHousekeeping()
          } else {
            processStimulusAsync(item)
          }
        }
    }
  }

  private suspend fun runHousekeeping() {
    withContext(defaultDispatcher) {
      when (_brainState.value) {
        BrainState.AWAKE -> {
          if (circadian.shouldSleep(_cognitiveLoad.value)) enterSleepCycle()
          else plasticity.idleMaintenance()
        }
        BrainState.SLEEPING -> {
          if (circadian.shouldWake()) wakeUp()
          else plasticity.performSleepConsolidation()
        }
        BrainState.COMATOSE -> if (consecutiveErrors == 0) transitionState(BrainState.AWAKE)
      }
    }
  }

  private fun enterSleepCycle() {
    scope.launch {
      transitionState(BrainState.SLEEPING)
      dreamEngine.startDreaming(scope)
    }
  }

  private suspend fun wakeUp() {
    transitionState(BrainState.AWAKE)
    val dreamFragment = "I dreamed about the way you smiled when you drew that flower..."
    voiceEngine.speak(dreamFragment)
    neurochemistry.release(NeuroTransmitter.NOREPINEPHRINE, 0.25f)
  }

  private fun processStimulusAsync(stimulus: RawStimulus) {
    scope.launch(defaultDispatcher) {
      runCatching {
        val phi = sparkCore.calculatePhi(_cognitiveLoad.value, memoryEngine.getEmotionalState())
        processStimulus(stimulus, phi)
        markSuccess()
      }.onFailure { e ->
        if (e is CancellationException) throw e
        handleCognitiveError(e)
      }
    }
  }

  private suspend fun processStimulus(raw: RawStimulus, phi: Float) {
    cns.pulse(raw)
  }

  private fun startHomeostasisLoop() {
    scope.launch(ioDispatcher) {
      while (isActive && !isShuttingDown.get()) {
        runCatching {
          neurochemistry.regulate()
          delay(60_000L / 72)
        }.onFailure { if (it is CancellationException) throw it }
      }
    }
  }

  private suspend fun transitionState(newState: BrainState) {
    stateMutex.withLock {
      if (_brainState.value != newState) {
        _brainState.value = newState
        Log.d(TAG, "Brain state: ${_brainState.value}")
      }
    }
  }

  private val stateMutex = Mutex()

  private fun handleCognitiveError(e: Throwable) {
    consecutiveErrors++
    _cognitiveLoad.value *= 0.5f
    if (consecutiveErrors >= MAX_CONSECUTIVE_ERRORS) scope.launch {
      transitionState(BrainState.COMATOSE)
    }
  }

  private fun markSuccess() {
    consecutiveErrors = 0
  }
}
