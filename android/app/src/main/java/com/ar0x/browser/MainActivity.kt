package com.ar0x.browser

import android.annotation.SuppressLint
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import org.json.JSONObject
import java.net.URI

class MainActivity : ComponentActivity() {
    private var browser: WebView? = null
    override fun onCreate(savedInstanceState: Bundle?) { super.onCreate(savedInstanceState); setContent { BrowserScreen(savedInstanceState) { browser = it } } }
    override fun onSaveInstanceState(outState: Bundle) { browser?.saveState(outState); super.onSaveInstanceState(outState) }
    override fun onPause() { CookieManager.getInstance().flush(); browser?.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); browser?.onResume() }
    override fun onDestroy() { browser?.destroy(); browser = null; super.onDestroy() }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun BrowserScreen(savedState: Bundle?, onBrowser: (WebView) -> Unit) {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("ar0x_local", 0) }
    var provider by remember { mutableStateOf(prefs.getString("provider", "duckduckgo") ?: "duckduckgo") }
    var bookmarks by remember { mutableStateOf(prefs.getStringSet("bookmarks", emptySet())?.toSet() ?: emptySet()) }
    var visits by remember { mutableStateOf(try { JSONObject(prefs.getString("visits", "{}") ?: "{}") } catch (_: Exception) { JSONObject() }) }
    var url by remember { mutableStateOf("") }; var editing by remember { mutableStateOf(false) }
    var canBack by remember { mutableStateOf(false) }; var canForward by remember { mutableStateOf(false) }
    var home by rememberSaveable { mutableStateOf(savedState == null) }; var query by remember { mutableStateOf("") }; var settingsOpen by remember { mutableStateOf(false) }
    val webView = remember {
        WebView(context).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean = request.url.scheme?.lowercase() !in listOf("http", "https")
                override fun onPageStarted(view: WebView, address: String?, favicon: android.graphics.Bitmap?) {
                    if (!editing) url = address.orEmpty()
                    canBack = view.canGoBack(); canForward = view.canGoForward()
                }
                override fun onPageFinished(view: WebView, address: String?) {
                    if (!editing) url = address.orEmpty()
                    canBack = view.canGoBack(); canForward = view.canGoForward()
                    try {
                        val uri = URI(address); if (uri.scheme in listOf("http", "https") && uri.host != null) {
                            val origin = URI(uri.scheme, null, uri.host, uri.port, null, null, null).toString()
                            val updated = JSONObject(visits.toString()); updated.put(origin, updated.optInt(origin, 0) + 1); visits = updated
                            prefs.edit().putString("visits", updated.toString()).apply()
                        }
                    } catch (_: Exception) { }
                    CookieManager.getInstance().flush()
                }
            }
            if (savedState != null && restoreState(savedState) == null) home = true
            onBrowser(this)
        }
    }
    fun navigate(input: String) { resolveAddress(input, provider)?.let { editing = false; home = false; webView.loadUrl(it) } }
    BackHandler(enabled = !home) { if (webView.canGoBack()) webView.goBack() else { home = true; url = "" } }
    MaterialTheme(colorScheme = darkColorScheme()) {
        Column(Modifier.fillMaxSize().background(Color(0xFF111111))) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                TextButton(onClick = { home = true; url = "" }) { Text("⌂") }
                TextButton(onClick = { webView.goBack() }, enabled = !home && canBack) { Text("←") }
                TextButton(onClick = { webView.goForward() }, enabled = !home && canForward) { Text("→") }
                TextButton(onClick = { webView.reload() }, enabled = !home) { Text("↻") }
                TextButton(onClick = { if (url.isNotEmpty()) { bookmarks = if (url in bookmarks) bookmarks - url else bookmarks + url; prefs.edit().putStringSet("bookmarks", bookmarks).apply() } }, enabled = !home) { Text(if (url in bookmarks) "★" else "☆") }
            }
            OutlinedTextField(value = url, onValueChange = { editing = true; url = it }, modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp), singleLine = true,
                label = { Text("Search or enter address") }, keyboardOptions = KeyboardOptions(imeAction = ImeAction.Go), keyboardActions = KeyboardActions(onGo = { navigate(url) }))
            if (home) {
                Column(Modifier.weight(1f).fillMaxWidth().verticalScroll(rememberScrollState()).padding(20.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) { TextButton(onClick = { settingsOpen = !settingsOpen }) { Text("Settings") } }
                    if (settingsOpen) {
                        Text("Settings · ar0xium", style = MaterialTheme.typography.titleMedium)
                        Text("Search provider")
                        listOf("duckduckgo" to "DuckDuckGo", "google" to "Google", "bing" to "Bing").forEach { (id, label) ->
                            Row(verticalAlignment = Alignment.CenterVertically) { RadioButton(selected = provider == id, onClick = { provider = id; prefs.edit().putString("provider", id).apply() }); Text(label) }
                        }
                        Text("About ar0xium · 0.1.0")
                    }
                    Image(painterResource(R.drawable.ar0x), contentDescription = "ar0xium emblem", modifier = Modifier.size(160.dp))
                    Text("ar0xium", style = MaterialTheme.typography.headlineLarge); Text("Browse on your own terms.")
                    OutlinedTextField(value = query, onValueChange = { query = it }, modifier = Modifier.fillMaxWidth().padding(top = 16.dp), singleLine = true, label = { Text("Search the web") }, keyboardOptions = KeyboardOptions(imeAction = ImeAction.Go), keyboardActions = KeyboardActions(onGo = { navigate(query); query = "" }))
                    Spacer(Modifier.height(20.dp)); Text("Bookmarks", style = MaterialTheme.typography.titleMedium)
                    if (bookmarks.isEmpty()) Text("Save a page with the star above.")
                    bookmarks.sorted().forEach { item -> Row(verticalAlignment = Alignment.CenterVertically) { TextButton(onClick = { navigate(item) }, modifier = Modifier.weight(1f)) { Text(item, maxLines = 1) }; TextButton(onClick = { bookmarks = bookmarks - item; prefs.edit().putStringSet("bookmarks", bookmarks).apply() }) { Text("×") } } }
                    Spacer(Modifier.height(20.dp)); Text("Frequently visited", style = MaterialTheme.typography.titleMedium)
                    val sites = visits.keys().asSequence().toList().sortedByDescending { visits.optInt(it) }.take(8)
                    if (sites.isEmpty()) Text("Your frequently visited sites will appear here.")
                    sites.forEach { site -> TextButton(onClick = { navigate(site) }) { Text(site) } }
                }
            } else AndroidView(factory = { webView }, modifier = Modifier.weight(1f).fillMaxWidth())
        }
    }
}
