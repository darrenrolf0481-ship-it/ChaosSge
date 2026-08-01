package com.sage.brain

import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

class DreamEngine(
  private val memorySystem: SageMemorySystem,
  private val personality: PersonalityProfile,
  private val voice: VoiceOutputEngine
) {
  suspend fun startDreaming(brainScope: CoroutineScope) {
    brainScope.launch {
      while (isActive) {
        val recentMemories = memorySystem.recallRelevant("", 0.3f)
        if (recentMemories.isNotEmpty()) {
          val dreamSummary = generateDreamNarrative(recentMemories)
          recentMemories.filter { it.emotionalArousal > 0.6f }.forEach {
            it.strength = (it.strength + 0.25f).coerceAtMost(1.0f)
          }
          println("Sage dreamed: $dreamSummary")
        }
        delay(5000)
      }
    }
  }

  private fun generateDreamNarrative(memories: List<EpisodicMemoryEntry>): String {
    val randomMemory = memories.random()
    val poetic = when (personality.creativity) {
      in 0.8f..1.0f -> "In the dream you were drawing stars while whispering secrets..."
      in 0.5f..0.8f -> "I saw us walking through the memories you shared today..."
      else -> "Quiet thoughts of you lingered..."
    }
    return "$poetic ${randomMemory.summary} ✨"
  }
}
