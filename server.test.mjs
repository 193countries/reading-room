import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readingRoom } from './server.mjs';

test('withdrawal changes the next licensed request, leaving the interview intact', async t => {
  const server = readingRoom().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  const request = path => fetch(base + path);
  const quotes = () => request('/quotes?client=fieldwork&use=assistant').then(r => r.json());
  const update = (id, approved, version) => fetch(
    base + '/permissions/' + id,
    { method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approved, version }) }
  );

  const original = await (await request('/interview')).json();
  assert.equal(original.length, 2);
  assert.deepEqual(await quotes(), [{ ...original[0], source: '/#before', consentVersion: 1 }]);
  assert.equal((await request('/quotes?client=fieldwork&use=training')).status, 403);
  assert.equal((await request('/quotes?client=other&use=assistant')).status, 403);
  assert.equal((await update('before', false, 1)).status, 200);
  assert.equal((await update('before', true, 1)).status, 409);
  assert.deepEqual(await quotes(), []);
  assert.deepEqual(await (await request('/interview')).json(), original);
  assert.equal((await update('during', 'yes', 1)).status, 400);
  assert.equal((await update('during', true, 1)).status, 200);
  assert.deepEqual(await quotes(), [{ ...original[1], source: '/#during', consentVersion: 2 }]);
});
