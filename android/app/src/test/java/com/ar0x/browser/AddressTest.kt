package com.ar0x.browser
import org.junit.Assert.*
import org.junit.Test
class AddressTest {
    @Test fun resolvesAddressesAndSearches() {
        assertEquals("https://example.com", resolveAddress("example.com"))
        assertEquals("http://localhost:8080/", resolveAddress("http://localhost:8080/"))
        assertEquals("https://duckduckgo.com/?q=hello+world", resolveAddress("hello world"))
        assertEquals("https://www.google.com/search?q=hello+world", resolveAddress("hello world", "google"))
        assertEquals("https://search.brave.com/search?q=cats+%26+dogs", resolveAddress("cats & dogs", "brave"))
        assertNull(resolveAddress("javascript:alert(1)"))
        assertNull(resolveAddress("file:///tmp/a"))
    }
}
