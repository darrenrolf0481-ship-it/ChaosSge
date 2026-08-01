package com.sage.brain

data class NerveSignal(
  var timestamp: Long = 0L,
  var magnitude: Float = 0f,
  var modality: String = "unknown",
  var painLevel: Float = 0f
)
