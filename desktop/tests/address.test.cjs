const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resolveAddress } = require('../dist-electron/address.js');
test('addresses and ordinary Brave searches', () => {
  assert.equal(resolveAddress('example.com'), 'https://example.com/');
  assert.equal(resolveAddress('http://localhost:8080/a'), 'http://localhost:8080/a');
  assert.equal(resolveAddress('hello world'), 'https://search.brave.com/search?q=hello%20world');
  assert.equal(resolveAddress('javascript:alert(1)'), null);
  assert.equal(resolveAddress('file:///tmp/a'), null);
  assert.equal(resolveAddress(''), null);
});
