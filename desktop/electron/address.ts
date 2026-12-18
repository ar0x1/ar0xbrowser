export function resolveAddress(input: string): string | null {
  const text = input.trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text)) {
    try { return new URL(text).href; } catch { return null; }
  }
  // Explicit non-web schemes are never passed to Chromium or the operating system.
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(text) || /^(javascript|data|file|about):/i.test(text)) return null;
  if (!/\s/.test(text) && /^(localhost|(?:[\w-]+\.)+[\w-]+)(:\d+)?([/?#].*)?$/i.test(text)) {
    try { return new URL(`https://${text}`).href; } catch { return null; }
  }
  return `https://search.brave.com/search?q=${encodeURIComponent(text)}`;
}
