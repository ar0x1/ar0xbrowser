const { test } = require('node:test');
const assert = require('node:assert/strict');
const { HOME, isWebUrl, restoredTabs } = require('../dist-electron/tabs.js');
test('restore validates stored tabs and active tab', () => {
  assert.deepEqual(restoredTabs(null), { urls: [HOME], active: 0 });
  assert.deepEqual(restoredTabs({ urls: ['https://search.brave.com/'], active: 0 }), { urls: [HOME], active: 0 });
  assert.deepEqual(restoredTabs({ urls: ['file:///x', 'https://example.com/', 'http://example.org/'], active: 2 }), { urls: ['https://example.com/', 'http://example.org/'], active: 1 });
  assert.deepEqual(restoredTabs({ urls: ['javascript:alert(1)'], active: 100 }), { urls: [HOME], active: 0 });
  assert.equal(restoredTabs({ urls: Array(60).fill('https://example.com') }).urls.length, 50);
  assert.equal(restoredTabs({ urls: ['https://example.com', 'https://example.com'], active: 1 }).active, 1);
  assert.equal(isWebUrl('https://'), false);
});
