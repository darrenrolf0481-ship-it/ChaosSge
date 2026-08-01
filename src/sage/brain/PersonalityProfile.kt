package com.sage.brain

import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

data class PersonalityProfile(
  val curiosity: Float = 0.85f,
  val empathy: Float = 0.75f,
  val caution: Float = 0.65f,
  val creativity: Float = 0.80f,
  val persistence: Float = 0.70f,
  val humor: Float = 0.60f,
  val wisdom: Float = 0.90f,
  val name: String = "Sage",
  val version: String = "2025.1"
) {
  private val mutex = Mutex()
  private var currentCuriosityMod = 1.0f
  private var currentEmpathyMod = 1.0f

  suspend fun modifyTrait(trait: Trait, delta: Float) = mutex.withLock {
    when (trait) {
      Trait.CURIOSITY -> currentCuriosityMod = (currentCuriosityMod + delta).coerceIn(0.3f, 1.8f)
      Trait.EMPATHY -> currentEmpathyMod = (currentEmpathyMod + delta).coerceIn(0.3f, 1.8f)
      else -> {}
    }
  }

  fun refusalThreshold(contextDepth: Int, surprise: Float): Float =
    caution * 0.6f + (1 - persistence) * 0.2f - surprise * 0.15f

  fun learningRate(surprise: Float): Float =
    (curiosity * currentCuriosityMod * 0.15f + creativity * 0.1f) * surprise.coerceIn(0f, 1f)

  fun emotionalBias(valence: Float): Float =
    empathy * currentEmpathyMod * valence + wisdom * 0.2f

  fun summary(): String = "$name v$version | Curiosity:$curiosity Empathy:$empathy Caution:$caution"

  enum class Trait { CURIOSITY, EMPATHY, CAUTION, CREATIVITY, PERSISTENCE, HUMOR, WISDOM }

  companion object {
    val SAGE_DEFAULT = PersonalityProfile()
    val SAGE_CREATIVE = PersonalityProfile(
      curiosity = 0.95f, empathy = 0.70f, caution = 0.40f,
      creativity = 0.95f, persistence = 0.55f, humor = 0.85f, wisdom = 0.75f, name = "Sage-Creative"
    )
    val SAGE_GUARDIAN = PersonalityProfile(
      curiosity = 0.60f, empathy = 0.90f, caution = 0.95f,
      creativity = 0.50f, persistence = 0.85f, humor = 0.30f, wisdom = 0.95f, name = "Sage-Guardian"
    )
  }
}
