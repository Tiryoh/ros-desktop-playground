import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveFs } from './archive.mjs';

test('9p metadata is local; reads fetch only intersecting blocks once', async () => {
  const reads = [];
  const fs = archiveFs({
    entries: { '/bin/tool': ['file', 0o755, 4, 3], '/tool': ['symlink', 0o777, 9, '/bin/tool'] },
    hashes: ['a', 'b', 'unused'], size: 4,
  }, async hash => {
    reads.push(hash);
    return Uint8Array.from(hash === 'a' ? [0, 1, 2, 3] : [4, 5, 6, 7]);
  });
  assert.equal(fs.getattr('/bin/tool').mode, 0o755);
  assert.equal(fs.readlink('/tool'), '/bin/tool');
  assert.deepEqual(fs.readdir('/bin'), [{ name: 'tool', type: 'file' }]);
  assert.throws(() => fs.getattr('/missing'), { code: 'ENOENT' });
  const file = fs.open('/bin/tool');
  assert.deepEqual(reads, []);
  assert.deepEqual([...await file.read(0, 1)], [3]);
  assert.deepEqual(reads, ['a']);
  assert.deepEqual([...await file.read(0, 9)], [3, 4, 5, 6]);
  assert.equal((await file.read(6, 1)).length, 0);
  assert.deepEqual(reads, ['a', 'b']);
});
