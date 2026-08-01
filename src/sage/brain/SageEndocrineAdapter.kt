package com.sage.brain

import com.sage.cns.EmotionalContext
import com.sage.cns.EndocrineSystem
import com.sage.cns.HormonalProfile
import com.sage.cns.RawStimulus

class SageEndocrineAdapter(
  private val neurochemistry: NeuroChemicalEnvironment
) : EndocrineSystem {
  override suspend fun evaluate(stimulus: RawStimulus): EmotionalContext {
    val arousal = neurochemistry.dopamine * 0.6f + neurochemistry.cortisol * 0.4f
    val valence = neurochemistry.serotonin - neurochemistry.cortisol * 0.5f
    return EmotionalContext(
      valence = valence.coerceIn(-1f, 1f),
      arousal = arousal.coerceIn(0f, 1f),
      hormonalProfile = currentProfile()
    )
  }

  override fun currentProfile(): HormonalProfile = HormonalProfile(
    cortisol = neurochemistry.cortisol,
    adrenaline = neurochemistry.adrenaline,
    dopamine = neurochemistry.dopamine
  )
}
