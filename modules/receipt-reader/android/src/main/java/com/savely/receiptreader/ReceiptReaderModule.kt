package com.savely.receiptreader

import android.net.Uri
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Reads the words on a photo with Google ML Kit, on the phone itself. */
class ReceiptReaderModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ReceiptReader")

    AsyncFunction("readWords") { uri: String, promise: Promise ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      val photo = InputImage.fromFilePath(context, Uri.parse(uri))
      val reader = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
      reader.process(photo)
        .addOnSuccessListener { text ->
          val words = text.textBlocks.flatMap { it.lines }.flatMap { it.elements }.mapNotNull { word ->
            word.boundingBox?.let {
              mapOf(
                "text" to word.text,
                "x" to it.left,
                "y" to it.top,
                "width" to it.width(),
                "height" to it.height(),
                "angle" to word.angle
              )
            }
          }
          promise.resolve(words)
        }
        .addOnFailureListener { promise.reject("ERR_RECEIPT_READER", it.message, it) }
        .addOnCompleteListener { reader.close() }
    }
  }
}
