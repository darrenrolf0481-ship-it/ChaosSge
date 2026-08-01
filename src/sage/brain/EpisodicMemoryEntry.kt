package com.sage.brain

import com.sage.cns.RawStimulus

data class EpisodicMemoryEntry(
  val id: String = java.util.UUID.randomUUID().toString(),
  val timestamp: Long = System.currentTimeMillis(),
  val stimulus: RawStimulus,
  val emotionalValence: Float,
  val emotionalArousal: Float,
  val multimodalTags: List<String>,
  val summary: String,
  var strength: Float = 1.0f
) {
  fun ageInDays() = (System.currentTimeMillis() - timestamp) / 86_400_000L
}
