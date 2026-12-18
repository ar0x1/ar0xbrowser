package com.ar0x.browser

import java.net.URLEncoder
import java.net.URI

fun resolveAddress(input: String): String? {
    val text = input.trim()
    if (text.isEmpty()) return null
    if (Regex("^https?://", RegexOption.IGNORE_CASE).containsMatchIn(text)) {
        return try { URI(text).takeIf { it.host != null }?.toASCIIString() } catch (_: Exception) { null }
    }
    if (Regex("^[a-z][a-z0-9+.-]*://|^(javascript|data|file|about):", RegexOption.IGNORE_CASE).containsMatchIn(text)) return null
    if (Regex("^(localhost|(?:[\\w-]+\\.)+[\\w-]+)(:\\d+)?([/?#].*)?$", RegexOption.IGNORE_CASE).matches(text)) return "https://$text"
    return "https://search.brave.com/search?q=" + URLEncoder.encode(text, "UTF-8")
}
