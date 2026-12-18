const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseHostRules, matchesHostRules } = require('../dist-electron/shield/rules.js');
const { siteOrigin, readPreferences, savePreferences, setSiteProtection, protectionFor } = require('../dist-electron/shield/preferences.js');

test('narrow host filters and exceptions do not broaden unsupported rules', () => {
  const rules = parseHostRules('! comment\n[Adblock Plus 2.0]\n||ads.example^\n@@||safe.ads.example^\n||track.example^$script\nexample.com##.ad\n||*.example^');
  assert.equal(rules.skipped, 3);
  assert.equal(matchesHostRules(rules, 'https://sub.ads.example/path'), true);
  assert.equal(matchesHostRules(rules, 'https://safe.ads.example/'), false);
  assert.equal(matchesHostRules(rules, 'https://notads.example/'), false);
  assert.equal(matchesHostRules(rules, 'https://track.example/'), false);
  assert.equal(matchesHostRules(rules, 'file://ads.example/'), false);
});

test('exact-origin exceptions persist and do not affect other sites or defaults', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ar0x-shield-'));
  try {
    const file = path.join(dir, 'preferences.json');
    const prefs = readPreferences(file);
    assert.equal(siteOrigin('HTTPS://Example.COM:443/path'), 'https://example.com');
    assert.equal(siteOrigin('https://user:pass@example.com/'), null);
    assert.equal(setSiteProtection(prefs, 'https://reddit.com/a', { ads: false, trackers: false }), true);
    prefs.defaults.ads = false;
    savePreferences(file, prefs);
    const restored = readPreferences(file);
    assert.deepEqual(protectionFor(restored, 'https://reddit.com/other'), { ads: false, trackers: false });
    assert.deepEqual(protectionFor(restored, 'https://sub.reddit.com/'), { ads: false, trackers: true });
    assert.deepEqual(protectionFor(restored, 'http://reddit.com/'), { ads: false, trackers: true });
    assert.deepEqual(protectionFor(restored, 'https://youtube.com/'), { ads: false, trackers: true });
    assert.equal(setSiteProtection(restored, 'https://reddit.com/', null), true);
    assert.deepEqual(protectionFor(restored, 'https://reddit.com/'), { ads: false, trackers: true });
    fs.writeFileSync(file, '{invalid');
    assert.deepEqual(protectionFor(readPreferences(file), 'https://example.com'), { ads: true, trackers: true });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
