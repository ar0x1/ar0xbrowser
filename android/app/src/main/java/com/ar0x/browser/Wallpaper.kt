package com.ar0x.browser

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import java.io.File

val wallpaperKeys = listOf("obsidian", "orbital", "halo", "void", "silhouette", "black", "charcoal", "slate", "violet", "custom")
fun validWallpaper(value: String?): String = value?.takeIf { it in wallpaperKeys } ?: "obsidian"
private const val MAX_BYTES = 3 * 1024 * 1024
private const val MAX_PIXELS = 16000000L
private fun customFile(context: Context) = File(context.filesDir, "custom_wallpaper")

/** Copy and validate a user-selected image without exposing a path to web content. */
fun saveCustomWallpaper(context: Context, uri: Uri): Boolean {
    val temp = File(context.filesDir, "custom_wallpaper.tmp")
    return try {
        context.contentResolver.openInputStream(uri)?.use { input ->
            temp.outputStream().use { output ->
                val buffer = ByteArray(8192)
                var total = 0
                while (true) {
                    val count = input.read(buffer)
                    if (count < 0) break
                    total += count
                    if (total > MAX_BYTES) throw IllegalArgumentException("Image too large")
                    output.write(buffer, 0, count)
                }
            }
        } ?: return false
        val options = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(temp.path, options)
        if (options.outMimeType !in listOf("image/png", "image/jpeg", "image/webp") || options.outWidth <= 0 || options.outHeight <= 0 || options.outWidth.toLong() * options.outHeight > MAX_PIXELS) false
        else temp.renameTo(customFile(context))
    } catch (_: Exception) { false } finally { temp.delete() }
}

fun loadCustomWallpaper(context: Context): Bitmap? {
    val file = customFile(context)
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(file.path, bounds)
    if (bounds.outWidth <= 0 || bounds.outHeight <= 0 || bounds.outWidth.toLong() * bounds.outHeight > MAX_PIXELS) return null
    var sample = 1
    while (bounds.outWidth / sample > 2048 || bounds.outHeight / sample > 2048) sample *= 2
    return BitmapFactory.decodeFile(file.path, BitmapFactory.Options().apply { inSampleSize = sample })
}
