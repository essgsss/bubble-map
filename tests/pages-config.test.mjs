import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePagesUrl } from '../scripts/pages-config.mjs';

test('project Pages URL keeps the repository path', () => {
  assert.equal(normalizePagesUrl('https://octocat.github.io/bubble-map'), 'https://octocat.github.io/bubble-map/');
});
test('existing trailing slash is not duplicated', () => {
  assert.equal(normalizePagesUrl('https://octocat.github.io/bubble-map/'), 'https://octocat.github.io/bubble-map/');
});
test('root Pages URL and custom domain work', () => {
  assert.equal(normalizePagesUrl('https://octocat.github.io'), 'https://octocat.github.io/');
  assert.equal(normalizePagesUrl('https://maps.example.com/'), 'https://maps.example.com/');
});
test('invalid, non-HTTPS and credential-containing addresses are rejected', () => {
  for (const value of ['', 'not-a-url', 'http://localhost:5173', 'https://user:pass@example.com/', 'https://example.com/?token=abc', 'https://example.com/#bad'])
    assert.throws(() => normalizePagesUrl(value));
});
