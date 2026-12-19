const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('address toolbars do not display the application name', () => {
  const desktop = fs.readFileSync(path.join(__dirname, '../src/main.tsx'), 'utf8');
  const header = desktop.match(/<header>[\s\S]*?<\/header>/);
  assert.ok(header, 'desktop toolbar exists');
  assert.match(header[0], /Search or enter address/);
  assert.doesNotMatch(header[0], /ar0xium/i);

  const android = fs.readFileSync(path.join(__dirname, '../../android/app/src/main/java/com/ar0x/browser/MainActivity.kt'), 'utf8');
  const start = android.indexOf('Column(Modifier.fillMaxSize().background(Color.Black))');
  const end = android.indexOf('if (clearConfirm)', start);
  assert.ok(start !== -1 && end > start, 'Android toolbar exists');
  const toolbar = android.slice(start, end);
  assert.match(toolbar, /Search or enter address/);
  assert.doesNotMatch(toolbar, /ar0xium/i);
});
