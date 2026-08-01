package com.sage.brain

import com.sage.cns.MemoryEngine
import com.sage.cns.NeuralState
import com.sage.cns.RawStimulus
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.util.*

class Damn1MemoryEngine : MemoryEngine {
  private val cache = object : LinkedHashMap<String, RawStimulus>(1000, 0.75f, true) {
    override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, RawStimulus>?): Boolean = size > 1000
  }
  private val mutex = Mutex()

  override suspend fun store(stimulus: RawStimulus, emotionalWeight: Float) = mutex.withLock {
    cache[stimulus.source + stimulus.timestamp] = stimulus
  }

  override suspend fun recall(pattern: String): List<RawStimulus> = mutex.withLock {
    cache.filter { it.key.contains(pattern, ignoreCase = true) }.values.toList()
  }

  override fun currentState(): NeuralState = object : NeuralState {}
  override fun getEmotionalState(): Any = "neutral"

  suspend fun pruneLowSalienceMemories() {}
  suspend fun consolidateMemories() {}
  fun close() {}
}
