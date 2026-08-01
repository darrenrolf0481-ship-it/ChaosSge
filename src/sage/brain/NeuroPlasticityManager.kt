package com.sage.brain

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class NeuroPlasticityManager(private val memoryEngine: Damn1MemoryEngine) {
  suspend fun idleMaintenance() = withContext(Dispatchers.Default) {
    memoryEngine.pruneLowSalienceMemories()
  }

  suspend fun performSleepConsolidation() = withContext(Dispatchers.Default) {
    memoryEngine.consolidateMemories()
  }
}
