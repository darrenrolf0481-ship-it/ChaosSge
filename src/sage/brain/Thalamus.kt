package com.sage.brain

class Thalamus(private val neurochemistry: NeuroChemicalEnvironment) {
  fun filterAndRelay(signal: NerveSignal): ThalamicSignal? {
    return if (neurochemistry.dopamine > 0.3f) {
      ThalamicSignal(payload = signal, salience = signal.magnitude * 0.8f)
    } else null
  }
}

data class ThalamicSignal(val payload: NerveSignal, val salience: Float)
