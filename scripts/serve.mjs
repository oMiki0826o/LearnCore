import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve('dist');
createServer(async (req, res) => {
  try {
    const path = resolve(
      root,
      '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname),
    );
    const file = path === root ? resolve(root, 'index.html') : path;
    if (!file.startsWith(root + sep)) throw Error();
    const data = await readFile(file);
    res.setHeader(
      'Content-Type',
      {
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript',
        '.mjs': 'text/javascript',
        '.woff2': 'font/woff2',
        '.svg': 'image/svg+xml',
        '.webmanifest': 'application/manifest+json',
        '.wasm': 'application/wasm',
        '.css': 'text/css',
        '.json': 'application/json',
      }[extname(file)] || 'application/octet-stream',
    );
    res.end(data);
  } catch {
    if (req.headers.accept?.includes('text/html')) {
      const page = await readFile(resolve(root, '404.html'), 'utf8').catch(() => 'Not found');
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(page.replace('href="/LearnCore/"', 'href="/"'));
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(8765, '127.0.0.1', () => console.log('http://127.0.0.1:8765'));
