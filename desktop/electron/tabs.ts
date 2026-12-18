export const HOME = 'https://search.brave.com/';
export function isWebUrl(value: string): boolean {
  try { const url = new URL(value); return (url.protocol === 'http:' || url.protocol === 'https:') && !!url.hostname; } catch { return false; }
}
export function restoredTabs(data: unknown): { urls: string[]; active: number } {
  if (typeof data !== 'object' || data === null) return { urls: [HOME], active: 0 };
  const saved = data as { urls?: unknown; active?: unknown };
  const original = Array.isArray(saved.urls) ? saved.urls.slice(0, 50) : [];
  const urls = original.filter((url): url is string => typeof url === 'string' && isWebUrl(url));
  if (!urls.length) return { urls: [HOME], active: 0 };
  const index = typeof saved.active === 'number' && Number.isInteger(saved.active) ? saved.active : 0;
  const selected = original[index];
  const active = typeof selected === 'string' && isWebUrl(selected)
    ? original.slice(0, index).filter((url: unknown) => typeof url === 'string' && isWebUrl(url)).length : 0;
  return { urls, active }; 
}
