package com.sage.brain

class CircadianRhythm {
  private var sleepCycleCounter = 0

  fun shouldSleep(cognitiveLoad: Float): Boolean {
    sleepCycleCounter++
    return cognitiveLoad > 0.85f || sleepCycleCounter > 120
  }

  fun shouldWake(): Boolean {
    return sleepCycleCounter % 60 == 0
  }
}
