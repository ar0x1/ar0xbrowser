const { test } = require('node:test'); const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { readLocal, saveLocal, removeLegacyVisits } = require('../dist-electron/local.js');
const { HOME, restoredTabs } = require('../dist-electron/tabs.js');
test('local preferences persist and old frequency counts are removed without deleting other data', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ar0x-local-'));
  try { const file = path.join(dir, 'data.json'); const data = readLocal(file); assert.equal(data.provider, 'duckduckgo'); assert.equal(data.wallpaper, 'obsidian');
    data.provider = 'brave'; data.wallpaper = 'halo'; data.bookmarks.push({ url: 'https://example.com/', title: 'Example', count: 0 });
    data.history.push({ id: '1', url: 'https://example.com/', time: 123 });
    saveLocal(file, data);
    const legacy = JSON.parse(fs.readFileSync(file, 'utf8')); legacy.visits = [{ url: 'https://example.com', count: 5 }]; legacy.futureSetting = { preserve: true }; fs.writeFileSync(file, JSON.stringify(legacy));
    removeLegacyVisits(file);
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')); assert.equal('visits' in raw, false); assert.deepEqual(raw.futureSetting, { preserve: true });
    const restored = readLocal(file); assert.equal(restored.provider, 'brave'); assert.equal(restored.wallpaper, 'halo'); assert.equal(restored.bookmarks[0].title, 'Example'); assert.equal(restored.history[0].id, '1');
    fs.writeFileSync(file, JSON.stringify({ wallpaper: '../../bad' })); assert.equal(readLocal(file).wallpaper, 'obsidian');
    assert.deepEqual(restoredTabs({ urls: [HOME], active: 0 }), { urls: [HOME], active: 0 });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
