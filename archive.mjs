// A read-only 9p export. The guest sees files, never the server's host paths.
export function archiveFs({ entries, hashes, size }, fetchBlock = download) {
  const nodes = new Map();
  const children = new Map();
  function add(path, type, mode, length, data) {
    if (path !== '/' && !nodes.has(path)) {
      const slash = path.lastIndexOf('/');
      const parent = path.slice(0, slash) || '/';
      if (!nodes.has(parent)) add(parent, 'dir', 0o755, 0);
      children.get(parent).push({ name: path.slice(slash + 1), type });
    }
    if (type === 'dir' && !children.has(path)) children.set(path, []);
    nodes.set(path, { type, mode, size: length, data, uid: 0, gid: 0, version: 1 });
  }
  add('/', 'dir', 0o755, 0);
  for (const [path, values] of Object.entries(entries)) add(path, ...values);
  function getattr(path) {
    const node = nodes.get(path);
    if (!node) throw Object.assign(Error(path), { code: 'ENOENT' });
    return node;
  }
  const blocks = new Map();
  function block(index) {
    const hash = hashes[index];
    if (!blocks.has(hash)) {
      blocks.set(hash, fetchBlock(hash).catch(error => {
        blocks.delete(hash);
        throw error;
      }));
    }
    return blocks.get(hash);
  }
  return {
    getattr,
    readlink: path => getattr(path).data,
    readdir: path => children.get(path),
    open(path) {
      const file = getattr(path);
      return { async read(offset, length) {
        const result = new Uint8Array(Math.max(0, Math.min(length, file.size - offset)));
        for (let done = 0; done < result.length;) {
          const pos = file.data + offset + done;
          const bytes = await block(Math.floor(pos / size));
          const start = pos % size;
          const piece = bytes.subarray(start, start + result.length - done);
          if (!piece.length) throw Error('Truncated archive block');
          result.set(piece, done);
          done += piece.length;
        }
        return result;
      } };
    },
  };
}

export async function download(hash) {
  if (!/^[a-f0-9]{64}$/.test(hash)) throw Error('Invalid block hash');
  const response = await fetch(`/chunks/${hash}`);
  if (!response.ok) throw Error(`Missing block ${hash}`);
  return new Uint8Array(await response.arrayBuffer());
}
