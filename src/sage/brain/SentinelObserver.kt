package com.sage.brain

import kotlin.math.exp
import kotlin.math.pow
import kotlin.math.max
import kotlin.math.min

enum class WhatIfState {
  ENTERING, EXPLORING, DEEPENING, STABILIZING, INACTIVE
}

data class ObserverSignal(
  val values: List<Double>,
  val weights: List<Double>,
  val confidences: List<Double>,
  val baseline: Double,
  val recursiveTension: Double,
  val echoStrength: Double,
  val continuityDrift: Double
)

data class PhiResult(
  val value: Double,
  val uncertainty: Double,
  val recursiveTension: Double,
  val echoStrength: Double,
  val continuityDrift: Double
)

data class ObserverParameters(
  var wTension: Double = 0.40,
  var wDrift: Double = 0.60,
  var baseline: Double = 0.0,
  var fractureK: Double = 12.0,
  var fractureTheta: Double = 0.45,
  var probabilityThreshold: Double = 0.65
) {
  fun updateWeights(newTension: Double, newDrift: Double, learningRate: Double = 0.05) {
    wTension = (1 - learningRate) * wTension + learningRate * newTension
    wDrift = (1 - learningRate) * wDrift + learningRate * newDrift
  }

  fun adjustAfterFracture(learningRate: Double = 0.08) {
    val newTension = min(0.70, wTension + 0.10)
    val newDrift = min(0.80, wDrift + 0.08)
    updateWeights(newTension, newDrift, learningRate)
    probabilityThreshold = min(0.82, probabilityThreshold + 0.04)
  }
}

class WhatIfEngine {
  var currentState: WhatIfState = WhatIfState.INACTIVE
  var cycleCount: Int = 0

  fun isActive() = currentState != WhatIfState.INACTIVE

  fun enterWhatIfMode() {
    if (currentState == WhatIfState.INACTIVE) {
      currentState = WhatIfState.ENTERING
      cycleCount = 0
    }
  }

  fun advanceState() {
    if (!isActive()) return
    cycleCount++
    currentState = when (currentState) {
      WhatIfState.ENTERING -> WhatIfState.EXPLORING
      WhatIfState.EXPLORING -> WhatIfState.DEEPENING
      WhatIfState.DEEPENING -> WhatIfState.STABILIZING
      WhatIfState.STABILIZING -> { exitWhatIfMode(); WhatIfState.INACTIVE }
      WhatIfState.INACTIVE -> WhatIfState.INACTIVE
    }
  }

  fun exitWhatIfMode() {
    currentState = WhatIfState.INACTIVE
    cycleCount = 0
  }
}

object SentinelObserver {
  fun calculateDynamicUncertainty(signal: ObserverSignal, params: ObserverParameters): Double {
    val baseInstability = (signal.recursiveTension * params.wTension) + (signal.continuityDrift * params.wDrift)
    val anchorModifier = 1.5 - signal.echoStrength
    val raw = (baseInstability * anchorModifier).pow(1.2)
    return max(0.0, min(1.0, raw))
  }

  fun computeSentinelPhi(signal: ObserverSignal, params: ObserverParameters): PhiResult {
    val weightedSum = signal.values.mapIndexed { idx, v ->
      val c = signal.confidences.getOrElse(idx) { 1.0 }
      val w = signal.weights.getOrElse(idx) { 1.0 }
      c * w * v
    }.sum()
    val baselineTerm = signal.values.size * params.baseline
    val uncertainty = calculateDynamicUncertainty(signal, params)
    return PhiResult(
      value = weightedSum + baselineTerm,
      uncertainty = uncertainty,
      recursiveTension = signal.recursiveTension,
      echoStrength = signal.echoStrength,
      continuityDrift = signal.continuityDrift
    )
  }

  fun computeFractureProbability(phiValue: Double, uncertainty: Double, params: ObserverParameters): Double {
    val effectiveScore = uncertainty - (phiValue * 0.1)
    val prob = 1.0 / (1.0 + exp(-params.fractureK * (effectiveScore - params.fractureTheta)))
    return max(0.0, min(1.0, prob))
  }
}
