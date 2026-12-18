/** Experimental host-rule subset; not connected to network interception. */
export type HostRules = { blocked: Set<string>; allowed: Set<string>; skipped: number };

// Accept only a deliberately narrow subset of ABP network rules. Unsupported
// options, cosmetic rules and wildcards must never silently become broader rules.
export function parseHostRules(text: string): HostRules {
  const blocked = new Set<string>();
  const allowed = new Set<string>();
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('!') || /^\[.*\]$/.test(line)) continue;
    const match = /^(\@\@)?\|\|([a-z0-9](?:[a-z0-9.-]*[a-z0-9])?)\^$/i.exec(line);
    if (!match || match[2].includes('..') || match[2].split('.').some(label => label.length > 63 || label.startsWith('-') || label.endsWith('-'))) { skipped++; continue; }
    (match[1] ? allowed : blocked).add(match[2].toLowerCase());
  }
  return { blocked, allowed, skipped };
}

function containsHost(domains: Set<string>, hostname: string): boolean {
  let host = hostname.toLowerCase().replace(/\.$/, '');
  while (host) {
    if (domains.has(host)) return true;
    const dot = host.indexOf('.');
    if (dot === -1) break;
    host = host.slice(dot + 1);
  }
  return false;
}

export function matchesHostRules(rules: HostRules, url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    return !containsHost(rules.allowed, parsed.hostname) && containsHost(rules.blocked, parsed.hostname);
  } catch { return false; }
}
