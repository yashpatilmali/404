// Zero-dependency local server that behaves like the Netlify deploy:
// real files are served with 200, and any path without a file gets
// public/404.html with a real HTTP 404 status. No redirects, no SPA fallback.
// Usage: node server.js   (PORT env var optional, default 8080)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('.', import.meta.url)), 'public');
const PORT = Number(process.env.PORT) || 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json'
};

async function findFile(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null; // malformed escapes are simply "not found"
  }
  if (decoded.includes('\0')) return null;
  const target = normalize(join(ROOT, decoded));
  if (target !== ROOT && !target.startsWith(ROOT + sep)) return null; // no path traversal
  for (const candidate of [target, join(target, 'index.html')]) {
    try {
      const info = await stat(candidate);
      if (info.isFile()) return candidate;
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  const file = await findFile(pathname);
  const status = file ? 200 : 404;
  const served = file || join(ROOT, '404.html');
  const body = await readFile(served);
  res.writeHead(status, {
    'Content-Type': TYPES[extname(served)] || 'application/octet-stream',
    'Content-Length': body.length,
    'Cache-Control': 'no-cache'
  });
  res.end(req.method === 'HEAD' ? undefined : body);
  console.log(status, req.method, pathname);
});

server.listen(PORT, () => {
  console.log(`Typillar Nursery running at http://localhost:${PORT}`);
  console.log(`Try a wrong address: http://localhost:${PORT}/deep/lost/page`);
});
