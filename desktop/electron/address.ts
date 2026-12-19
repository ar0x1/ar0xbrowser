export const SEARCH_PROVIDERS = { duckduckgo: 'https://duckduckgo.com/?q=', google: 'https://www.google.com/search?q=', bing: 'https://www.bing.com/search?q=', brave: 'https://search.brave.com/search?q=' } as const;
export type SearchProvider = keyof typeof SEARCH_PROVIDERS;
export function isSearchProvider(value: unknown): value is SearchProvider { return typeof value === 'string' && Object.hasOwn(SEARCH_PROVIDERS, value); }
export function resolveAddress(input: string, provider: SearchProvider = 'duckduckgo'): string | null {
  const text = input.trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text)) { try { return new URL(text).href; } catch { return null; } }
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(text) || /^(javascript|data|file|about):/i.test(text)) return null;
  if (!/\s/.test(text) && /^(localhost|(?:[\w-]+\.)+[\w-]+)(:\d+)?([/?#].*)?$/i.test(text)) {
    try { return new URL(`https://${text}`).href; } catch { return null; }
  }
  return `${SEARCH_PROVIDERS[provider]}${encodeURIComponent(text)}`;
}
