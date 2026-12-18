import fs from 'node:fs';

export type Protection = { ads: boolean; trackers: boolean };
export type ShieldPreferences = { defaults: Protection; sites: Record<string, Protection> };
const DEFAULT: Protection = { ads: true, trackers: true };

// A site exception is an exact web origin: scheme, hostname and effective port.
// Subdomains and HTTP/HTTPS are intentionally distinct.
export function siteOrigin(value: string): string | null {
  try {
    const url = new URL(value);
    if ((url.protocol !== 'http:' && url.protocol !== 'https:') || !url.hostname || url.username || url.password) return null;
    return url.origin;
  } catch { return null; }
}
function validProtection(value: unknown): value is Protection {
  if (!value || typeof value !== 'object') return false;
  const entry = value as Record<string, unknown>;
  return typeof entry.ads === 'boolean' && typeof entry.trackers === 'boolean';
}
export function readPreferences(file: string): ShieldPreferences {
  let raw: { defaults?: unknown; sites?: unknown } = {};
  try { const value: unknown = JSON.parse(fs.readFileSync(file, 'utf8')); if (value && typeof value === 'object' && !Array.isArray(value)) raw = value; } catch { /* Missing or invalid settings use safe defaults. */ }
  const defaults = validProtection(raw.defaults) ? { ...raw.defaults } : { ...DEFAULT };
  const sites: Record<string, Protection> = Object.create(null);
  if (raw.sites && typeof raw.sites === 'object' && !Array.isArray(raw.sites)) {
    for (const [key, value] of Object.entries(raw.sites)) {
      const origin = siteOrigin(key);
      if (origin === key && validProtection(value)) sites[origin] = { ads: value.ads, trackers: value.trackers };
    }
  }
  return { defaults, sites };
}
export function protectionFor(prefs: ShieldPreferences, url: string): Protection | null {
  const origin = siteOrigin(url);
  if (!origin) return null;
  return { ...(Object.hasOwn(prefs.sites, origin) ? prefs.sites[origin] : prefs.defaults) };
}
export function setSiteProtection(prefs: ShieldPreferences, url: string, protection: Protection | null): boolean {
  const origin = siteOrigin(url);
  if (!origin || (protection !== null && !validProtection(protection))) return false;
  if (protection === null) delete prefs.sites[origin];
  else prefs.sites[origin] = { ads: protection.ads, trackers: protection.trackers };
  return true;
}
export function savePreferences(file: string, prefs: ShieldPreferences): void {
  // Write to the same directory so rename is atomic on supported filesystems.
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(prefs), { mode: 0o600 });
  fs.renameSync(temporary, file);
}
