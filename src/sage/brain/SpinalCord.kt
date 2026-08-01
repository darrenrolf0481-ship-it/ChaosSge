package com.sage.brain

class SpinalCord(private val neurochemistry: NeuroChemicalEnvironment) {
  fun checkReflex(signal: NerveSignal): Reflex? {
    return if (signal.painLevel > 0.7f) Reflex(type = "withdraw", isAversive = true) else null
  }
}

data class Reflex(val type: String, val isAversive: Boolean)
