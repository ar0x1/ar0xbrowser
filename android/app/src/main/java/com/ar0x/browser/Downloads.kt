package com.ar0x.browser

import android.app.DownloadManager
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.webkit.URLUtil

/** DownloadManager owns transfers and keeps them running when the app is closed. */
data class BrowserDownload(val id: Long, val name: String, val status: Int, val received: Long, val total: Long)

class BrowserDownloads(private val context: Context) {
    private val manager = context.getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
    private val prefs = context.getSharedPreferences("ar0x_local", Context.MODE_PRIVATE)
    private fun ids(): List<Long> = (prefs.getStringSet("download_ids", emptySet()) ?: emptySet()).mapNotNull { it.toLongOrNull() }.sortedDescending().take(100)

    fun enqueue(address: String, disposition: String?, mimeType: String?): Boolean {
        return try {
            val uri = Uri.parse(address)
            if (uri.scheme?.lowercase() !in listOf("http", "https") || uri.host.isNullOrBlank()) return false
            val guessed = URLUtil.guessFileName(address, disposition, mimeType)
            val safe = guessed.replace(Regex("[^A-Za-z0-9._-]"), "_").trim('.').take(100).ifEmpty { "download" }
            val filename = "${System.currentTimeMillis()}_$safe"
            val request = DownloadManager.Request(uri).setTitle(safe)
                .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            val mime = mimeType?.substringBefore(';')?.trim()
            if (mime != null && Regex("^[A-Za-z0-9.+-]+/[A-Za-z0-9.+-]+$").matches(mime)) request.setMimeType(mime)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
            else request.setDestinationInExternalFilesDir(context, Environment.DIRECTORY_DOWNLOADS, filename)
            // Do not forward WebView cookies: redirects could disclose credentials to another origin.
            val id = manager.enqueue(request)
            prefs.edit().putStringSet("download_ids", (listOf(id) + ids()).take(100).map { it.toString() }.toSet()).apply()
            true
        } catch (_: Exception) { false }
    }

    fun list(): List<BrowserDownload> {
        val result = mutableListOf<BrowserDownload>()
        for (id in ids()) {
            try {
                manager.query(DownloadManager.Query().setFilterById(id))?.use { cursor ->
                    if (cursor.moveToFirst()) result.add(BrowserDownload(
                        id, cursor.getString(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TITLE)) ?: "Download",
                        cursor.getInt(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)),
                        cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)),
                        cursor.getLong(cursor.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES))
                    ))
                }
            } catch (_: Exception) { /* A removed or inaccessible download is omitted. */ }
        }
        return result
    }

    fun cancel(id: Long) { try { manager.remove(id) } catch (_: Exception) { } }
    fun open(id: Long): Boolean {
      return try {
        val uri = manager.getUriForDownloadedFile(id) ?: return false
        val intent = Intent(Intent.ACTION_VIEW).setDataAndType(uri, manager.getMimeTypeForDownloadedFile(id) ?: "application/octet-stream")
            .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent); true
      } catch (_: ActivityNotFoundException) { false } catch (_: SecurityException) { false }
    }
}
