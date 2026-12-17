import { test } from 'node:test';
import assert from 'node:assert/strict';
import fetchModel, { imageUrl } from '../lib/fetchModelData.js';
test('fetchModel calls the backend and returns parsed JSON', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/user/list');
    assert.equal(options.headers.Accept, 'application/json');
    assert.equal(options.credentials, 'include');
    return new Response(JSON.stringify([{ first_name: 'Ian' }]), { status: 200 });
  };
  try {
    assert.deepEqual(await fetchModel('/user/list'), [{ first_name: 'Ian' }]);
  } finally {
    globalThis.fetch = original;
  }
});
test('fetchModel rejects with API error message', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ message: 'User not found' }), { status: 400 });
  try {
    await assert.rejects(fetchModel('/user/bad'), /User not found/);
  } finally {
    globalThis.fetch = original;
  }
});
test('image path uses the backend image endpoint', () => {
  assert.equal(imageUrl('a b.jpg'), '/images/a%20b.jpg');
});
