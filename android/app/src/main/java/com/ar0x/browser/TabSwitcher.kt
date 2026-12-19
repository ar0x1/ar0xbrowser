package com.ar0x.browser

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp

@Composable
fun TabSwitcher(
    tabs: List<BrowserTab>, activeId: Int, wallpaper: String, customRevision: Int,
    onSelect: (BrowserTab) -> Unit, onClose: (BrowserTab) -> Unit,
    onNewTab: () -> Unit, onDone: () -> Unit, modifier: Modifier = Modifier
) {
    val context = LocalContext.current
    val customImage = remember(wallpaper, customRevision) {
        if (wallpaper == "custom") loadCustomWallpaper(context)?.asImageBitmap() else null
    }
    val wallpaperResource = when (wallpaper) {
        "orbital" -> R.drawable.wallpaper_orbital
        "halo" -> R.drawable.wallpaper_halo
        "void" -> R.drawable.wallpaper_void
        "silhouette" -> R.drawable.wallpaper_silhouette
        else -> R.drawable.home_wallpaper
    }
    val solidColor = when (wallpaper) {
        "black" -> Color.Black; "charcoal" -> Color(0xFF171719)
        "slate" -> Color(0xFF30333B); "violet" -> Color(0xFF241D32); else -> null
    }
    Column(modifier.background(Color(0xFF151518)).padding(horizontal = 16.dp, vertical = 12.dp)) {
        Box(Modifier.align(Alignment.CenterHorizontally).width(36.dp).height(4.dp).background(Color(0xFF66666A), RoundedCornerShape(50)))
        Spacer(Modifier.height(14.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Column { Text("Tabs", style = MaterialTheme.typography.titleLarge); Text("${tabs.size} open", color = Color.LightGray, style = MaterialTheme.typography.bodySmall) }
            Row { TextButton(onClick = onDone) { Text("Done") }; Button(onClick = onNewTab) { Text("+ New tab") } }
        }
        Spacer(Modifier.height(14.dp))
        LazyVerticalGrid(columns = GridCells.Fixed(2), modifier = Modifier.weight(1f), horizontalArrangement = Arrangement.spacedBy(12.dp), verticalArrangement = Arrangement.spacedBy(12.dp), contentPadding = PaddingValues(bottom = 16.dp)) {
            items(tabs, key = { it.id }) { tab ->
                val selected = tab.id == activeId
                val borderColor = animateColorAsState(if (selected) Color(0xFFB9A8DE) else Color(0xFF45454A), animationSpec = tween(200), label = "tab border color")
                val borderWidth = animateDpAsState(if (selected) 2.dp else 1.dp, animationSpec = tween(200), label = "tab border width")
                val cardColor = animateColorAsState(if (selected) Color(0xFF29262F) else Color(0xFF222226), animationSpec = tween(200), label = "tab card color")
                Column(Modifier.fillMaxWidth().background(cardColor.value, RoundedCornerShape(14.dp)).border(borderWidth.value, borderColor.value, RoundedCornerShape(14.dp)).clickable { onSelect(tab) }.padding(10.dp)) {
                    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text(if (tab.home) "New tab" else tab.title, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Text(if (tab.home) "ar0xium" else tab.url, color = Color.LightGray, style = MaterialTheme.typography.bodySmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        }
                        IconButton(onClick = { onClose(tab) }, modifier = Modifier.size(40.dp).semantics { contentDescription = "Close ${if (tab.home) "New tab" else tab.title}" }) { Text("×") }
                    }
                    Spacer(Modifier.height(8.dp))
                    Box(Modifier.fillMaxWidth().height(140.dp).background(Color(0xFF0C0C0E), RoundedCornerShape(8.dp)), contentAlignment = Alignment.Center) {
                        if (tab.home) {
                            if (customImage != null) Image(customImage, contentDescription = null, modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
                            else if (solidColor != null) Box(Modifier.fillMaxSize().background(solidColor))
                            else Image(painterResource(wallpaperResource), contentDescription = null, modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
                            Box(Modifier.fillMaxWidth(0.7f).height(20.dp).background(Color(0xDD171719), RoundedCornerShape(6.dp)))
                        } else {
                            val image = tab.preview
                            if (image != null) Image(image.asImageBitmap(), contentDescription = "Page preview", modifier = Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
                            else Text("Preview unavailable", color = Color.Gray, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                    Text(if (selected) "ACTIVE" else "OPEN", color = if (selected) Color(0xFFD3C1F3) else Color.Gray, style = MaterialTheme.typography.labelSmall)
                }
            }
        }
    }
}
