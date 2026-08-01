package com.sage.brain

class SparkCore {
  fun calculatePhi(cognitiveLoad: Float, emotionalState: Any): Float {
    val loadFactor = 1f - cognitiveLoad * 0.4f
    val emotionFactor = 0.6f
    return (loadFactor * 0.7f + emotionFactor * 0.3f).coerceIn(0.1f, 1.0f)
  }
}
