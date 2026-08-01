package com.sage.brain

import android.content.Context
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import java.util.Locale
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlin.coroutines.resume

class VoiceOutputEngine(context: Context) : TextToSpeech.OnInitListener {
  private val tts = TextToSpeech(context, this)

  override fun onInit(status: Int) {
    if (status == TextToSpeech.SUCCESS) {
      tts.language = Locale.US
      tts.setSpeechRate(0.95f)
      tts.setPitch(1.05f)
    }
  }

  suspend fun speak(text: String, utteranceId: String = "sage_${System.currentTimeMillis()}") =
    suspendCancellableCoroutine { cont ->
      tts.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
        override fun onDone(utteranceId: String?) { cont.resume(Unit) }
        override fun onError(utteranceId: String?, errorCode: Int) { cont.resume(Unit) }
        override fun onStart(utteranceId: String?) {}
      })
      tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, utteranceId)
    }

  fun shutdown() = tts.shutdown()
}
