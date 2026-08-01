package com.sage.brain

enum class EmotionalState { ALERT, NEUTRAL, CALM }

data class SageResponse(
  val text: String,
  val emotionalState: EmotionalState,
  val phi: Float,
  val isReflex: Boolean = false,
  val isIgnored: Boolean = false,
  val metadata: Map<String, Any> = emptyMap()
)
