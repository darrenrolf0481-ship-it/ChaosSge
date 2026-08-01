package com.sage.brain

import android.content.Context
import com.sage.cns.RawStimulus
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.io.File

class SageMemorySystem(
  private val context: Context,
  private val personality: PersonalityProfile,
  private val neurochemistry: NeuroChemicalEnvironment
) {
  private val mutex = Mutex()
  private val episodic = mutableListOf<EpisodicMemoryEntry>()
  private val semantic = mutableMapOf<String, String>()
  private val workingMemory = ArrayDeque<RawStimulus>(20)

  suspend fun storeExperience(stimulus: RawStimulus, valence: Float, arousal: Float, tags: List<String>) = mutex.withLock {
    workingMemory.addLast(stimulus)
    if (workingMemory.size > 20) workingMemory.removeFirst()

    val strength = 0.6f + neurochemistry.dopamine * 0.4f
    val entry = EpisodicMemoryEntry(
      stimulus = stimulus,
      emotionalValence = valence,
      emotionalArousal = arousal,
      multimodalTags = tags,
      summary = "User ${if (valence > 0) "felt good" else "was serious"} about ${stimulus.source}",
      strength = strength
    )
    episodic.add(0, entry)

    if (personality.wisdom > 0.8f && strength > 0.7f) {
      semantic["last_${stimulus.source}"] = entry.summary
    }
  }

  suspend fun recallRelevant(query: String, currentArousal: Float): List<EpisodicMemoryEntry> = mutex.withLock {
    episodic
      .filter { it.strength > 0.2f }
      .sortedByDescending {
        (if (it.summary.contains(query, ignoreCase = true)) 10 else 0) +
        (if (it.emotionalArousal > currentArousal * 0.8f) 5 else 0) +
        (1.0 / (it.ageInDays() + 1))
      }
      .take(5)
  }

  fun getWorkingMemory() = workingMemory.toList()
  fun learnFact(key: String, value: String) { semantic[key] = value }
  fun recallFact(key: String) = semantic[key]
}
