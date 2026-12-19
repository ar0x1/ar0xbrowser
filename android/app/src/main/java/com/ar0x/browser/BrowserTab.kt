package com.ar0x.browser

import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.ViewGroup
import android.webkit.WebView
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue

/** Each tab owns its WebView and navigation state; snapshots stay in memory only. */
class BrowserTab(val id: Int, val view: WebView) {
    var url by mutableStateOf("")
    var title by mutableStateOf("New tab")
    var home by mutableStateOf(true)
    var canBack by mutableStateOf(false)
    var canForward by mutableStateOf(false)
    var preview by mutableStateOf<Bitmap?>(null)

    fun capturePreview() {
        if (home || view.width <= 0 || view.height <= 0) return
        try {
            val width = minOf(view.width, 480)
            val height = (view.height.toFloat() * width / view.width).toInt().coerceIn(1, 720)
            val image = Bitmap.createBitmap(width, height, Bitmap.Config.RGB_565)
            val canvas = Canvas(image)
            canvas.scale(width.toFloat() / view.width, width.toFloat() / view.width)
            view.draw(canvas)
            preview = image
        } catch (_: RuntimeException) {
            preview = null
        }
    }

    fun destroy() {
        (view.parent as? ViewGroup)?.removeView(view)
        view.stopLoading()
        view.destroy()
        preview = null
    }
}
