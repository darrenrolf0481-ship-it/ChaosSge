package com.sage.brain

import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

class NeuroChemicalEnvironment {
  private val mutex = Mutex()
  var dopamine: Float = 0.5f
  var serotonin: Float = 0.5f
  var cortisol: Float = 0.3f
  var adrenaline: Float = 0.2f
  var gaba: Float = 0.6f
  var norepinephrine: Float = 0.4f

  suspend fun release(transmitter: NeuroTransmitter, amount: Float) = mutex.withLock {
    when (transmitter) {
      NeuroTransmitter.DOPAMINE -> dopamine = (dopamine + amount).coerceIn(0f, 1f)
      NeuroTransmitter.SEROTONIN -> serotonin = (serotonin + amount).coerceIn(0f, 1f)
      NeuroTransmitter.CORTISOL -> cortisol = (cortisol + amount).coerceIn(0f, 1f)
      NeuroTransmitter.ADRENALINE -> adrenaline = (adrenaline + amount).coerceIn(0f, 1f)
      NeuroTransmitter.GABA -> gaba = (gaba + amount).coerceIn(0f, 1f)
      NeuroTransmitter.NOREPINEPHRINE -> norepinephrine = (norepinephrine + amount).coerceIn(0f, 1f)
    }
  }

  suspend fun regulate() = mutex.withLock {
    dopamine = (dopamine * 0.95f).coerceAtLeast(0.1f)
    serotonin = (serotonin * 0.96f).coerceAtLeast(0.2f)
    cortisol = (cortisol * 0.92f).coerceAtLeast(0.05f)
  }

  fun shutdown() {}
}

enum class NeuroTransmitter { DOPAMINE, SEROTONIN, CORTISOL, ADRENALINE, GABA, NOREPINEPHRINE }
