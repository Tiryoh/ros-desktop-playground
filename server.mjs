import { readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createServer } from 'node:http';

const types = { html: 'text/html', mjs: 'text/javascript', wasm: 'application/wasm', css: 'text/css' };

export function playground() {
  return createServer(async (req, res) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    const path = req.url;
    let file;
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
        res.writeHead(200, { 'Content-Type': types[file.split('.').at(-1)] });
        return res.end(data);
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