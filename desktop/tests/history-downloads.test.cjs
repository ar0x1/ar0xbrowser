const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { readLocal, saveLocal } = require('../dist-electron/local.js');
test('history and download metadata persist, with unfinished downloads marked interrupted', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ar0x-history-'));
  try {
    const file = path.join(dir, 'local.json');
    const data = readLocal(file);
    assert.deepEqual(data.history, []); assert.deepEqual(data.downloads, []);
    data.history.push({ id: 'visit', url: 'https://example.com/', time: 100 });
    data.downloads.push({ id: 'download', filename: 'example.txt', received: 5, total: 10, state: 'progressing', time: 100 });
    data.downloads.push({ id: 'done', filename: 'saved.txt', received: 10, total: 10, state: 'completed', time: 101, path: '/tmp/saved.txt' });
    assert.equal(saveLocal(file, data), true);
    const restored = readLocal(file);
    assert.equal(restored.history[0].url, 'https://example.com/');
    assert.equal(restored.downloads[0].state, 'interrupted');
    assert.equal(restored.downloads[0].received, 5);
    assert.equal(restored.downloads[1].path, '/tmp/saved.txt');
    fs.writeFileSync(file, JSON.stringify({ history: [{ id: 'bad', url: 'file:///tmp/x', time: 1 }] }));
    assert.deepEqual(readLocal(file).history, []);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('download indicator handles multiple and unknown-size transfers', () => {
  const { downloadProgress } = require('../dist-electron/downloads.js');
  assert.deepEqual(downloadProgress([]), { count: 0, percent: null });
  assert.deepEqual(downloadProgress([{ state: 'progressing', received: 25, total: 100 }, { state: 'progressing', received: 25, total: 100 }, { state: 'completed', received: 1, total: 1 }]), { count: 2, percent: 25 });
  assert.deepEqual(downloadProgress([{ state: 'progressing', received: 2, total: 0 }]), { count: 1, percent: null });
  assert.equal(downloadProgress([{ state: 'progressing', received: 150, total: 100 }]).percent, 100);
});
