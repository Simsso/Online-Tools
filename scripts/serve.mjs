// Minimal static server for dist/ that mimics production: /slug serves dist/slug/index.html,
// unknown paths get dist/404.html with status 404.  Usage: node scripts/serve.mjs [port]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL(`../${process.env.DIST_DIR ?? 'dist'}/`, import.meta.url));
const PORT = Number(process.argv[2] ?? process.env.PORT ?? 8080);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg',
  '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.wasm': 'application/wasm',
};

async function resolve(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch { return null; }
  const clean = normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  const candidates = [join(DIST, clean), join(DIST, clean, 'index.html')];
  for (const file of candidates) {
    if (!file.startsWith(DIST)) continue;
    const s = await stat(file).catch(() => null);
    if (s?.isFile()) return file;
  }
  return null;
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const file = await resolve(pathname);
  if (!file) {
    res.writeHead(404, { 'content-type': TYPES['.html'] });
    return res.end(await readFile(join(DIST, '404.html')));
  }
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(await readFile(file));
}).listen(PORT, () => console.log(`serving ${DIST} on http://localhost:${PORT}`));
