package com.ar0x.browser

import org.junit.Assert.assertEquals
import org.junit.Test

class WallpaperTest {
    @Test fun selectsOnlyBundledWallpapers() {
        assertEquals("halo", validWallpaper("halo"))
        assertEquals("violet", validWallpaper("violet"))
        assertEquals("custom", validWallpaper("custom"))
        assertEquals("obsidian", validWallpaper(null))
        assertEquals("obsidian", validWallpaper("../../outside"))
    }
}
