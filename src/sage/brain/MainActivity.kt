package com.sage.brain

import android.os.Bundle
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch

class MainActivity : AppCompatActivity() {
  private lateinit var brain: SageAIBrain

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val tv = TextView(this).apply {
      text = "Sage AI Brain Active — Moto G Stylus 2025"
      textSize = 18f
      setPadding(32, 32, 32, 32)
    }
    setContentView(tv)

    brain = SageAIBrain(this)

    lifecycleScope.launch {
      brain.brainState.collect { state ->
        tv.text = "Sage AI Brain State: $state"
      }
    }
  }
}
