import fs from 'node:fs';
import { isSearchProvider, type SearchProvider } from './address';
import { isWebUrl } from './tabs';
export const WALLPAPERS = ['obsidian', 'orbital', 'halo', 'void', 'eclipse', 'black', 'charcoal', 'slate', 'violet', 'custom'] as const;
export type Wallpaper = typeof WALLPAPERS[number];
export function isWallpaper(value: unknown): value is Wallpaper { return typeof value === 'string' && (WALLPAPERS as readonly string[]).includes(value); }
export function isCustomImage(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 4 * 1024 * 1024) return false;
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const bytes = Buffer.from(match[2], 'base64');
  if (!bytes.length || bytes.length > 3 * 1024 * 1024 || bytes.toString('base64') !== match[2]) return false;
  if (match[1] === 'png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (match[1] === 'jpeg') return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  return bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
}
export type Site = { url: string; title: string; count: number };
export type HistoryEntry = { id: string; url: string; time: number };
export type DownloadRecord = { id: string; filename: string; received: number; total: number; state: string; time: number; path?: string };
// Retain legacy saved bookmarks on disk without exposing the removed feature.
export type LocalData = { provider: SearchProvider; wallpaper: Wallpaper; customWallpaper?: string; bookmarks: Site[]; history: HistoryEntry[]; downloads: DownloadRecord[] };
export function readLocal(file: string): LocalData {
  let data: Partial<LocalData> = {}; try { data = JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch { /* first run */ }
  const clean = (items: unknown): Site[] => Array.isArray(items) ? items.filter(x => x && typeof x.url === 'string' && isWebUrl(x.url) && typeof x.title === 'string' && typeof x.count === 'number' && Number.isFinite(x.count)).slice(0, 100) : [];
  const customWallpaper = isCustomImage(data.customWallpaper) ? data.customWallpaper : undefined;
  return { provider: isSearchProvider(data.provider) ? data.provider : 'duckduckgo', wallpaper: isWallpaper(data.wallpaper) && (data.wallpaper !== 'custom' || customWallpaper) ? data.wallpaper : 'obsidian', customWallpaper, bookmarks: clean(data.bookmarks),
    history: Array.isArray(data.history) ? data.history.filter(x => x && typeof x.id === 'string' && typeof x.url === 'string' && isWebUrl(x.url) && typeof x.time === 'number' && Number.isFinite(x.time)).slice(0, 500) : [],
    downloads: Array.isArray(data.downloads) ? data.downloads.filter(x => x && typeof x.id === 'string' && typeof x.filename === 'string' && typeof x.received === 'number' && typeof x.total === 'number' && typeof x.state === 'string' && typeof x.time === 'number').slice(0, 100).map(x => ({ id: x.id, filename: x.filename, received: x.received, total: x.total, state: x.state === 'progressing' ? 'interrupted' : x.state, time: x.time, path: typeof x.path === 'string' ? x.path : undefined })) : [] };
}
export function saveLocal(file: string, data: LocalData) { try { fs.writeFileSync(file + '.tmp', JSON.stringify(data), { mode: 0o600 }); fs.renameSync(file + '.tmp', file); return true; } catch (err) { console.error('Could not save local data:', err); return false; } }
// Remove only the obsolete frequency data, preserving history and other settings.
export function removeLegacyVisits(file: string): void {
  try {
    const data: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data) || !Object.hasOwn(data, 'visits')) return;
    delete (data as Record<string, unknown>).visits;
    fs.writeFileSync(file + '.tmp', JSON.stringify(data), { mode: 0o600 });
    fs.renameSync(file + '.tmp', file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') console.error('Could not remove old frequency data:', error);
  }
}
