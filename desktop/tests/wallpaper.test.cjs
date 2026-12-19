const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { isWallpaper, isCustomImage, readLocal, saveLocal } = require('../dist-electron/local.js');
test('solid presets and custom wallpapers are validated and persisted locally', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ar0x-wallpaper-'));
  try {
    const file = path.join(dir, 'local.json');
    const data = readLocal(file);
    assert.equal(isWallpaper('violet'), true);
    assert.equal(isWallpaper('../../outside'), false);
    assert.equal(isCustomImage('data:image/svg+xml;base64,PHN2Zz4='), false);
    assert.equal(isCustomImage('data:image/png;base64,AAAA'), false);
    assert.equal(isCustomImage('data:image/png;base64,' + 'A'.repeat(4 * 1024 * 1024)), false);
    const png = 'data:image/png;base64,' + fs.readFileSync(path.join(__dirname, '../public/ar0x.png')).toString('base64');
    assert.equal(isCustomImage(png), true);
    data.customWallpaper = png; data.wallpaper = 'custom'; assert.equal(saveLocal(file, data), true);
    assert.equal(readLocal(file).wallpaper, 'custom');
    assert.equal(readLocal(file).customWallpaper, png);
    fs.writeFileSync(file, JSON.stringify({ wallpaper: 'custom', customWallpaper: 'data:image/svg+xml;base64,PHN2Zz4=' }));
    assert.equal(readLocal(file).wallpaper, 'obsidian');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
