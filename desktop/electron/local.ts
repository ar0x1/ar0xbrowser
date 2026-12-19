import fs from 'node:fs';
import { isSearchProvider, type SearchProvider } from './address';
import { isWebUrl } from './tabs';
export type Site = { url: string; title: string; count: number };
export type LocalData = { provider: SearchProvider; bookmarks: Site[]; visits: Site[] };
export function readLocal(file: string): LocalData {
  let data: Partial<LocalData> = {}; try { data = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch { /* first run */ }
  const clean = (items: unknown): Site[] => Array.isArray(items) ? items.filter(x => x && typeof x.url === 'string' && isWebUrl(x.url) && typeof x.title === 'string' && typeof x.count === 'number' && Number.isFinite(x.count)).slice(0, 100) : [];
  return { provider: isSearchProvider(data.provider) ? data.provider : 'duckduckgo', bookmarks: clean(data.bookmarks), visits: clean(data.visits) };
}
export function saveLocal(file: string, data: LocalData) { try { fs.writeFileSync(file + '.tmp', JSON.stringify(data), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); } catch (err) { console.error('Could not save local data:', err); } }
export function recordVisit(data: LocalData, url: string, title: string) { if (!isWebUrl(url)) return; const origin = new URL(url).origin; const old = data.visits.find(x => x.url === origin); if (old) { old.count++; old.title = title || new URL(origin).hostname; } else data.visits.push({ url: origin, title: title || new URL(origin).hostname, count: 1 }); data.visits.sort((a,b) => b.count - a.count); data.visits = data.visits.slice(0, 100); }
