const { test } = require('node:test'); const assert = require('node:assert/strict');
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path');
const { readLocal, saveLocal, recordVisit } = require('../dist-electron/local.js');
const { HOME, restoredTabs } = require('../dist-electron/tabs.js');
test('local preferences, bookmarks and visits persist', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ar0x-local-'));
  try { const file = path.join(dir, 'data.json'); const data = readLocal(file); assert.equal(data.provider, 'duckduckgo'); assert.equal(data.wallpaper, 'obsidian');
    data.provider = 'brave'; data.wallpaper = 'halo'; data.bookmarks.push({ url: 'https://example.com/', title: 'Example', count: 0 });
    recordVisit(data, 'https://example.com/one', ''); recordVisit(data, 'https://example.com/two', '');
    saveLocal(file, data); const restored = readLocal(file); assert.equal(restored.provider, 'brave'); assert.equal(restored.wallpaper, 'halo'); assert.equal(restored.bookmarks[0].title, 'Example'); assert.equal(restored.visits[0].count, 2);
    fs.writeFileSync(file, JSON.stringify({ wallpaper: '../../bad' })); assert.equal(readLocal(file).wallpaper, 'obsidian');
    assert.deepEqual(restoredTabs({ urls: [HOME], active: 0 }), { urls: [HOME], active: 0 });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
