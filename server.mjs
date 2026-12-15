import { readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';

const types = { html: 'text/html', mjs: 'text/javascript', wasm: 'application/wasm', css: 'text/css' };

export function playground() {
  return createServer(async (req, res) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    const path = req.url;
    let file;
    const chunk = /^\/chunks\/[a-f0-9]{64}$/.test(path);
    const index = /^\/(lyrical|jazzy|turtlesim|jazzy-turtlesim)\.json$/.test(path);
    if (chunk) file = `.images${path}`;
    if (index) file = `.images${path}.gz`;
    if (path === '/archive.mjs') file = 'archive.mjs';
    if (path === '/' || /^\/(lyrical|jazzy|(?:jazzy-)?(?:turtlesim|desktop))$/.test(path)) file = 'index.html';
    if (path === '/xterm.mjs') file = 'node_modules/@xterm/xterm/lib/xterm.mjs';
    if (path === '/xterm.css') file = 'node_modules/@xterm/xterm/css/xterm.css';
    if (path === '/desktop.mjs' || path === '/desktop.css') file = path.slice(1);
    if (req.method === 'GET' && /^\/(lyrical|jazzy|turtlesim|jazzy-turtlesim)\.tar$/.test(path)) {
      const archive = createReadStream(new URL(`.images${path}`, import.meta.url));
      archive.on('error', () => res.headersSent ? res.destroy() : res.writeHead(404).end());
      res.on('close', () => archive.destroy());
      return archive.pipe(res);
    }
    if (path === '/boot.mjs' || path === '/gui.mjs') file = path.slice(1);
    if (/^\/sdk\/(?:_chunks\/)?[\w.-]+\.(mjs|wasm)$/.test(path)) {
      file = `node_modules/unkernel/dist/${path.slice(5)}`;
    }
    if (file && req.method === 'GET') {
      try {
        const data = await readFile(new URL(file, import.meta.url));
        const tag = `"${createHash('sha256').update(data).digest('hex')}"`;
        res.setHeader('Cache-Control', chunk ? 'private, max-age=31536000, immutable' : 'private, no-cache');
        res.setHeader('ETag', tag);
        if (req.headers['if-none-match'] === tag) return res.writeHead(304).end();
        const type = chunk ? 'application/octet-stream' : index ? 'application/json' : types[file.split('.').at(-1)];
        const body = chunk || index ? data : gzipSync(data, { level: 2 });
        res.writeHead(200, { 'Content-Type': type, 'Content-Encoding': 'gzip', 'Content-Length': body.length });
        return res.end(body);
      } catch (error) {
        if (error.code !== 'ENOENT') return res.writeHead(500).end();
      }
    }
    res.writeHead(404).end();
  });
}

if (import.meta.main) {
  playground().listen(8080, '127.0.0.1', () => console.log('http://127.0.0.1:8080/'));
}