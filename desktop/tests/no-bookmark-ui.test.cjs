const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
test('bookmark controls and star icons are not exposed in either app', () => {
  for (const file of ['../src/main.tsx', '../electron/preload.ts', '../../android/app/src/main/java/com/ar0x/browser/MainActivity.kt']) {
    const source = fs.readFileSync(path.join(__dirname, file), 'utf8');
    assert.doesNotMatch(source, /bookmark|★|☆/i, file);
  }
});
