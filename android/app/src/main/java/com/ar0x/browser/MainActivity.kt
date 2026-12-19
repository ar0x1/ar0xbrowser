package com.ar0x.browser

import android.annotation.SuppressLint
import android.app.DownloadManager
import android.widget.Toast
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.webkit.WebStorage
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import org.json.JSONObject
import org.json.JSONArray
import java.text.DateFormat
import java.util.Date
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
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
    var history by remember { mutableStateOf(try { JSONArray(prefs.getString("history", "[]") ?: "[]") } catch (_: Exception) { JSONArray() }) }
    var panel by remember { mutableStateOf("Settings") }
    var clearConfirm by remember { mutableStateOf(false) }
    var clearStatus by remember { mutableStateOf("") }
    var historySearch by remember { mutableStateOf("") }
    val downloadManager = remember { BrowserDownloads(context) }
    var downloads by remember { mutableStateOf<List<BrowserDownload>>(emptyList()) }
    var downloadMessage by remember { mutableStateOf("") }
    LaunchedEffect(downloadManager) {
        while (true) {
            downloads = withContext(Dispatchers.IO) { downloadManager.list() }
            delay(1000)
        }
    }
    var wallpaper by remember { mutableStateOf(validWallpaper(prefs.getString("wallpaper", "obsidian"))) }
    var customRevision by remember { mutableIntStateOf(0) }
    var wallpaperError by remember { mutableStateOf("") }
    val imagePicker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            if (saveCustomWallpaper(context, uri)) {
                wallpaper = "custom"; customRevision++; wallpaperError = ""
                prefs.edit().putString("wallpaper", wallpaper).apply()
            } else wallpaperError = "Choose a PNG, JPEG, or WebP image under 3 MB and 16 megapixels."
        }
    }
    var menuOpen by remember { mutableStateOf(false) }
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
            setDownloadListener { address, _, disposition, mimeType, _ ->
                val started = downloadManager.enqueue(address, disposition, mimeType)
                downloadMessage = if (started) "Download started" else "Could not start download"
                Toast.makeText(context, downloadMessage, Toast.LENGTH_SHORT).show()
            }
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
                            val nextHistory = JSONArray().put(JSONObject().put("url", address).put("time", System.currentTimeMillis()))
                            for (i in 0 until minOf(history.length(), 499)) nextHistory.put(history.getJSONObject(i))
                            history = nextHistory
                            prefs.edit().putString("visits", updated.toString()).putString("history", nextHistory.toString()).apply()
                        }
                    } catch (_: Exception) { }
                    CookieManager.getInstance().flush()
                }
            }
            if (savedState != null && restoreState(savedState) == null) home = true
            onBrowser(this)
        }
    }
    fun navigate(input: String) { resolveAddress(input, provider)?.let { editing = false; settingsOpen = false; home = false; webView.loadUrl(it) } }
    BackHandler(enabled = settingsOpen || !home) { if (settingsOpen) settingsOpen = false else if (webView.canGoBack()) webView.goBack() else { home = true; url = "" } }
    MaterialTheme(colorScheme = darkColorScheme()) {
        Column(Modifier.fillMaxSize().background(Color(0xFF111111))) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                TextButton(modifier = Modifier.weight(1f), contentPadding = PaddingValues(0.dp), onClick = { home = true; url = "" }) { Text("⌂") }
                TextButton(modifier = Modifier.weight(1f), contentPadding = PaddingValues(0.dp), onClick = { webView.goBack() }, enabled = !home && canBack) { Text("←") }
                TextButton(modifier = Modifier.weight(1f), contentPadding = PaddingValues(0.dp), onClick = { webView.goForward() }, enabled = !home && canForward) { Text("→") }
                TextButton(modifier = Modifier.weight(1f), contentPadding = PaddingValues(0.dp), onClick = { webView.reload() }, enabled = !home) { Text("↻") }
                val active = downloads.filter { it.status == DownloadManager.STATUS_PENDING || it.status == DownloadManager.STATUS_RUNNING || it.status == DownloadManager.STATUS_PAUSED }
                if (active.isNotEmpty()) {
                    val total = active.sumOf { it.total.coerceAtLeast(0) }
                    val received = active.sumOf { it.received.coerceAtLeast(0) }
                    val percent = if (total > 0 && active.all { it.total > 0 }) ((received * 100 / total).coerceIn(0, 100)).toInt() else null
                    IconButton(modifier = Modifier.semantics { contentDescription = if (percent == null) "Downloads in progress" else "Downloads $percent percent" }, onClick = { panel = "Downloads"; settingsOpen = true }) {
                        Box(contentAlignment = Alignment.Center) {
                            CircularProgressIndicator(modifier = Modifier.size(34.dp), strokeWidth = 2.dp)
                            Text(if (percent == null) "↓" else "$percent%", style = MaterialTheme.typography.labelSmall)
                        }
                    }
                }
                Box {
                    IconButton(modifier = Modifier.semantics { contentDescription = "Browser menu" }, onClick = { menuOpen = true }) { Text("⋮", style = MaterialTheme.typography.headlineSmall) }
                    DropdownMenu(expanded = menuOpen, onDismissRequest = { menuOpen = false }) {
                        listOf("Settings", "History", "Downloads", "Manage browsing data", "Tools", "About").forEach { item ->
                            DropdownMenuItem(text = { Text(item) }, onClick = { menuOpen = false; panel = item; settingsOpen = true })
                        }
                    }
                }
            }
            OutlinedTextField(value = url, onValueChange = { editing = true; url = it }, modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp), singleLine = true,
                label = { Text("Search or enter address") }, keyboardOptions = KeyboardOptions(imeAction = ImeAction.Go), keyboardActions = KeyboardActions(onGo = { navigate(url) }))
            if (clearConfirm) {
                AlertDialog(onDismissRequest = { clearConfirm = false }, title = { Text("Clear browsing data?") }, text = { Text("This clears history, cookies, site storage and cache and may sign you out.") },
                    confirmButton = { TextButton(onClick = { clearConfirm = false; history = JSONArray(); visits = JSONObject(); prefs.edit().putString("history", "[]").putString("visits", "{}").apply(); webView.clearHistory(); webView.clearCache(true); WebStorage.getInstance().deleteAllData(); CookieManager.getInstance().removeAllCookies { CookieManager.getInstance().flush(); clearStatus = "Browsing data cleared. Open pages may recreate data." } }) { Text("Clear") } },
                    dismissButton = { TextButton(onClick = { clearConfirm = false }) { Text("Cancel") } })
            }
            if (settingsOpen) {
                Column(Modifier.weight(1f).fillMaxWidth().background(Color(0xFF1B1B1E)).verticalScroll(rememberScrollState()).padding(16.dp)) {
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                        Text(panel, style = MaterialTheme.typography.titleMedium)
                        TextButton(onClick = { settingsOpen = false }) { Text("Close") }
                    }
                    if (panel == "Settings") {
                    Text("Search provider")
                    listOf("duckduckgo" to "DuckDuckGo", "google" to "Google", "bing" to "Bing", "brave" to "Brave Search").forEach { (id, label) ->
                        Row(verticalAlignment = Alignment.CenterVertically) { RadioButton(selected = provider == id, onClick = { provider = id; prefs.edit().putString("provider", id).apply() }); Text(label) }
                    }
                    Text("Wallpaper", style = MaterialTheme.typography.titleMedium)
                    listOf("obsidian" to "Obsidian", "orbital" to "Orbital", "halo" to "Halo", "void" to "Void", "silhouette" to "Silhouette").forEach { (id, label) ->
                        Row(verticalAlignment = Alignment.CenterVertically) { RadioButton(selected = wallpaper == id, onClick = { wallpaper = id; prefs.edit().putString("wallpaper", id).apply() }); Text(label) }
                    }
                    Text("Solid colors", style = MaterialTheme.typography.titleMedium)
                    listOf("black" to "Black", "charcoal" to "Charcoal", "slate" to "Slate", "violet" to "Violet").forEach { (id, label) ->
                        Row(verticalAlignment = Alignment.CenterVertically) { RadioButton(selected = wallpaper == id, onClick = { wallpaper = id; prefs.edit().putString("wallpaper", id).apply() }); Text(label) }
                    }
                    TextButton(onClick = { imagePicker.launch(arrayOf("image/png", "image/jpeg", "image/webp")) }) { Text("Choose your image") }
                    if (java.io.File(context.filesDir, "custom_wallpaper").isFile) TextButton(onClick = { wallpaper = "custom"; prefs.edit().putString("wallpaper", wallpaper).apply() }) { Text("Use saved custom image") }
                    if (wallpaperError.isNotEmpty()) Text(wallpaperError, color = MaterialTheme.colorScheme.error)
                    Text("Bookmarks", style = MaterialTheme.typography.titleMedium)
                    val currentPage = webView.url.orEmpty()
                    TextButton(enabled = !home && currentPage.startsWith("http"), onClick = { bookmarks = if (currentPage in bookmarks) bookmarks - currentPage else bookmarks + currentPage; prefs.edit().putStringSet("bookmarks", bookmarks).apply() }) { Text(if (currentPage in bookmarks) "Remove current bookmark" else "Bookmark current page") }
                    if (bookmarks.isEmpty()) Text("No bookmarks yet.")
                    bookmarks.sorted().forEach { item -> Row(verticalAlignment = Alignment.CenterVertically) { TextButton(onClick = { navigate(item) }, modifier = Modifier.weight(1f)) { Text(item, maxLines = 1) }; TextButton(onClick = { bookmarks = bookmarks - item; prefs.edit().putStringSet("bookmarks", bookmarks).apply() }) { Text("×") } } }
                    Spacer(Modifier.height(16.dp)); Text("Frequently visited", style = MaterialTheme.typography.titleMedium)
                    val sites = visits.keys().asSequence().toList().sortedByDescending { visits.optInt(it) }.take(8)
                    if (sites.isEmpty()) Text("No frequently visited sites yet.")
                    sites.forEach { site -> TextButton(onClick = { navigate(site) }) { Text(site) } }
                    }
                    if (panel == "History") {
                        OutlinedTextField(value = historySearch, onValueChange = { historySearch = it }, singleLine = true, label = { Text("Search history") })
                        TextButton(onClick = { history = JSONArray(); visits = JSONObject(); prefs.edit().putString("history", "[]").putString("visits", "{}").apply(); webView.clearHistory() }) { Text("Clear history") }
                        if (history.length() == 0) Text("No browsing history yet.")
                        for (i in 0 until history.length()) {
                            val entry = history.optJSONObject(i) ?: continue
                            val address = entry.optString("url")
                            if (!address.contains(historySearch, ignoreCase = true)) continue
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Column(Modifier.weight(1f)) { TextButton(onClick = { navigate(address) }) { Text(address, maxLines = 2) }; Text(DateFormat.getDateTimeInstance().format(Date(entry.optLong("time")))) }
                                TextButton(onClick = { val updated = JSONArray(); for (j in 0 until history.length()) if (j != i) updated.put(history.getJSONObject(j)); history = updated; prefs.edit().putString("history", updated.toString()).apply() }) { Text("Delete") }
                            }
                        }
                    }
                    if (panel == "Downloads") {
                        if (downloadMessage.isNotEmpty()) Text(downloadMessage)
                        if (downloads.isEmpty()) Text("No downloads yet.")
                        downloads.forEach { item ->
                            val status = when (item.status) { DownloadManager.STATUS_PENDING -> "Pending"; DownloadManager.STATUS_RUNNING -> "Downloading"; DownloadManager.STATUS_PAUSED -> "Paused"; DownloadManager.STATUS_SUCCESSFUL -> "Completed"; else -> "Failed" }
                            Text(item.name, style = MaterialTheme.typography.bodyMedium)
                            Text("$status · ${item.received.coerceAtLeast(0) / 1024} KB" + if (item.total > 0) " / ${item.total / 1024} KB" else "")
                            if (item.status == DownloadManager.STATUS_SUCCESSFUL) TextButton(onClick = { if (!downloadManager.open(item.id)) downloadMessage = "No app could open this file." }) { Text("Open") }
                            if (item.status == DownloadManager.STATUS_PENDING || item.status == DownloadManager.STATUS_RUNNING || item.status == DownloadManager.STATUS_PAUSED) TextButton(onClick = { downloadManager.cancel(item.id) }) { Text("Cancel") }
                        }
                        Text("Downloads are saved on this device. Some sites require sign-in and may not permit downloads in this browser.")
                    }
                    if (panel == "Manage browsing data") {
                        Text("Clear history, frequently visited sites, cookies, site storage and cache. You may be signed out. Bookmarks and downloaded files are not removed.")
                        TextButton(onClick = { clearConfirm = true }) { Text("Clear browsing data") }
                        if (clearStatus.isNotEmpty()) Text(clearStatus)
                    }
                    if (panel == "Tools") TextButton(onClick = { settingsOpen = false; if (!home) webView.reload() }) { Text("Reload page") }
                    if (panel == "About") {
                        Text("Browse Beyond Ordinary.", style = MaterialTheme.typography.titleMedium)
                        Text("ar0xium is a minimal, privacy-focused web browser developed by ar0x, a solo developed application.")
                        Text("Built from scratch as a browsing application using Chromium technology, ar0xium focuses on simplicity, privacy and a distraction-free browsing experience.")
                        Spacer(Modifier.height(12.dp)); Text("Our Vision", style = MaterialTheme.typography.titleMedium)
                        Text("A cleaner, simpler way to explore the internet, with more control over your browsing experience.")
                        Text("Simple. Private. Yours."); Text("ar0xium · Developed by ar0x (ar0x1).\n© 2026 ar0x.")
                        TextButton(onClick = { navigate("https://github.com/ar0x1/ar0xbrowser") }) { Text("GitHub repository") }
                    }
                }
            } else if (home) {
                Box(Modifier.weight(1f).fillMaxWidth().background(Color.Black)) {
                    val wallpaperResource = when (wallpaper) {
                        "orbital" -> R.drawable.wallpaper_orbital
                        "halo" -> R.drawable.wallpaper_halo
                        "void" -> R.drawable.wallpaper_void
                        "silhouette" -> R.drawable.wallpaper_silhouette
                        else -> R.drawable.home_wallpaper
                    }
                    val customImage = remember(wallpaper, customRevision) { if (wallpaper == "custom") loadCustomWallpaper(context)?.asImageBitmap() else null }
                    val solidColor = when (wallpaper) { "black" -> Color.Black; "charcoal" -> Color(0xFF171719); "slate" -> Color(0xFF30333B); "violet" -> Color(0xFF241D32); else -> null }
                    if (customImage != null) Image(customImage, contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                    else if (solidColor != null) Box(Modifier.fillMaxSize().background(solidColor))
                    else Image(painterResource(wallpaperResource), contentDescription = null, contentScale = ContentScale.Crop, modifier = Modifier.fillMaxSize())
                    Box(Modifier.fillMaxSize().background(Color.Black.copy(alpha = 0.2f)))
                    OutlinedTextField(value = query, onValueChange = { query = it }, modifier = Modifier.align(Alignment.Center).fillMaxWidth().padding(horizontal = 20.dp).background(Color(0xE6101012), MaterialTheme.shapes.medium), singleLine = true,
                        placeholder = { Text("Search the web or enter a URL") }, keyboardOptions = KeyboardOptions(imeAction = ImeAction.Go), keyboardActions = KeyboardActions(onGo = { navigate(query); query = "" }))
                }
            } else AndroidView(factory = { webView }, modifier = Modifier.weight(1f).fillMaxWidth())
        }
    }
}
