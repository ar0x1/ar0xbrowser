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
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView

class MainActivity : ComponentActivity() {
    private var browser: WebView? = null
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { BrowserScreen(savedInstanceState) { browser = it } }
    }
    override fun onSaveInstanceState(outState: Bundle) { browser?.saveState(outState); super.onSaveInstanceState(outState) }
    override fun onPause() { CookieManager.getInstance().flush(); browser?.onPause(); super.onPause() }
    override fun onResume() { super.onResume(); browser?.onResume() }
    override fun onDestroy() { browser?.destroy(); browser = null; super.onDestroy() }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun BrowserScreen(savedState: Bundle?, onBrowser: (WebView) -> Unit) {
    val context = LocalContext.current
    var url by remember { mutableStateOf("") }
    var editing by remember { mutableStateOf(false) }
    var canBack by remember { mutableStateOf(false) }
    var canForward by remember { mutableStateOf(false) }
    val webView = remember {
        WebView(context).apply {
            settings.javaScriptEnabled = true // Required by modern websites; no JavaScript bridge is exposed.
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.setSupportMultipleWindows(false)
            CookieManager.getInstance().setAcceptCookie(true)
            CookieManager.getInstance().setAcceptThirdPartyCookies(this, true)
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean =
                    request.url.scheme?.lowercase() !in listOf("http", "https")
                override fun onPageStarted(view: WebView, address: String?, favicon: android.graphics.Bitmap?) {
                    if (!editing) url = address.orEmpty()
                    canBack = view.canGoBack(); canForward = view.canGoForward()
                }
                override fun onPageFinished(view: WebView, address: String?) {
                    if (!editing) url = address.orEmpty()
                    canBack = view.canGoBack(); canForward = view.canGoForward()
                    CookieManager.getInstance().flush()
                }
            }
            if (savedState == null || restoreState(savedState) == null) loadUrl("https://search.brave.com/")
            onBrowser(this)
        }
    }
    BackHandler(enabled = canBack) { webView.goBack() }
    MaterialTheme(colorScheme = darkColorScheme()) {
        Column(Modifier.fillMaxSize().background(Color(0xFF111111))) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                TextButton(onClick = { webView.goBack() }, enabled = canBack) { Text("←") }
                TextButton(onClick = { webView.goForward() }, enabled = canForward) { Text("→") }
                TextButton(onClick = { webView.reload() }) { Text("↻") }
                Text("ar0x.", modifier = Modifier.padding(16.dp))
            }
            OutlinedTextField(value = url, onValueChange = { editing = true; url = it }, modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp),
                singleLine = true, label = { Text("Search or enter address") },
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Go), keyboardActions = KeyboardActions(onGo = {
                    resolveAddress(url)?.let { editing = false; webView.loadUrl(it) }
                }))
            AndroidView(factory = { webView }, modifier = Modifier.weight(1f).fillMaxWidth())
        }
    }
}
