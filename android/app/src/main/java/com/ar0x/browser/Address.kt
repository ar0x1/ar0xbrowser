package com.ar0x.browser

import java.net.URLEncoder
import java.net.URI

fun resolveAddress(input: String, provider: String = "duckduckgo"): String? {
    val text = input.trim()
    if (text.isEmpty()) return null
    if (Regex("^https?://", RegexOption.IGNORE_CASE).containsMatchIn(text)) {
        return try { URI(text).takeIf { it.host != null }?.toASCIIString() } catch (_: Exception) { null }
    }
    if (Regex("^[a-z][a-z0-9+.-]*://|^(javascript|data|file|about):", RegexOption.IGNORE_CASE).containsMatchIn(text)) return null
    if (Regex("^(localhost|(?:[\\w-]+\\.)+[\\w-]+)(:\\d+)?([/?#].*)?$", RegexOption.IGNORE_CASE).matches(text)) return "https://$text"
    val base = when (provider) { "google" -> "https://www.google.com/search?q="; "bing" -> "https://www.bing.com/search?q="; "brave" -> "https://search.brave.com/search?q="; else -> "https://duckduckgo.com/?q=" }
    return base + URLEncoder.encode(text, "UTF-8")
}
