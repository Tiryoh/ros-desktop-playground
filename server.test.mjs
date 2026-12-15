import assert from 'node:assert/strict';
import test from 'node:test';
import { playground } from './server.mjs';

test('isolates the page and keeps project files private', async t => {
  const server = playground().listen(0, '127.0.0.1');
  t.after(() => server.close());
  await new Promise(resolve => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  for (const path of ['/server.mjs', '/.git', '/sdk/..%2Fserver.mjs', '/sdk/node.d.mts']) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('Cross-Origin-Opener-Policy'), 'same-origin');
    assert.equal(response.headers.get('Cross-Origin-Embedder-Policy'), 'require-corp');
  }
});