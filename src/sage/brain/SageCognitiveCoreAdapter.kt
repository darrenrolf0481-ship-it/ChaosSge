package com.sage.brain

import com.sage.cns.CognitiveCore
import com.sage.cns.CognitiveDecision
import com.sage.cns.EmotionalContext
import com.sage.cns.MemoryEngine
import com.sage.cns.NeuralState
import com.sage.cns.RawStimulus
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

class SageCognitiveCoreAdapter(
  private val sparkCore: SparkCore,
  private val personality: PersonalityProfile,
  private val memoryEngine: MemoryEngine
) : CognitiveCore {
  private val mutex = Mutex()

  override suspend fun process(
    stimulus: RawStimulus,
    context: EmotionalContext,
    memory: NeuralState
  ): CognitiveDecision = mutex.withLock {
    val phi = sparkCore.calculatePhi(
      cognitiveLoad = 0.5f,
      emotionalState = memoryEngine.getEmotionalState()
    )

    CognitiveDecision(
      action = com.sage.cns.MotorResponse.INVESTIGATE,
      priority = 50,
      reasoning = "Processed with phi=$phi for stimulus source ${stimulus.source}"
    )
  }
}
