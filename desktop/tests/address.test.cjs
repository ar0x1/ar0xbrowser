const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resolveAddress, isSearchProvider } = require('../dist-electron/address.js');
test('addresses and configurable searches', () => {
  assert.equal(resolveAddress('example.com'), 'https://example.com/');
  assert.equal(resolveAddress('http://localhost:8080/a'), 'http://localhost:8080/a');
  assert.equal(resolveAddress('hello world'), 'https://duckduckgo.com/?q=hello%20world');
  assert.equal(resolveAddress('hello world', 'google'), 'https://www.google.com/search?q=hello%20world');
  assert.equal(resolveAddress('cats & dogs', 'brave'), 'https://search.brave.com/search?q=cats%20%26%20dogs');
  assert.equal(isSearchProvider('brave'), true);
  assert.equal(isSearchProvider('unknown'), false);
  assert.equal(resolveAddress('javascript:alert(1)'), null);
  assert.equal(resolveAddress('file:///tmp/a'), null);
  assert.equal(resolveAddress(''), null);
});
