// Runs the app on your computer with throwaway storage: npm run dev
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

process.env.PAUSE_STORE ??= 'memory';
process.env.APP_KEY ??= 'local-development-key-only';
const root = new URL('..', import.meta.url).pathname, port = process.env.PORT || 3000;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const apis = Object.fromEntries(await Promise.all(['open', 'sync', 'state', 'pause', 'login', 'icons', 'icon'].map(async n => [n, (await import(`../api/${n}.js`)).default])));

http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path.startsWith('/api/')) { const f = apis[path.slice(5)]; if (f) return f(req, res); res.statusCode = 404; return res.end(); }
  let file = normalize(path === '/' ? '/index.html' : path);
  if (!extname(file)) file += '.html';
  try { const data = await readFile(join(root, 'public', file)); res.setHeader('Content-Type', types[extname(file)] || 'application/octet-stream'); res.end(data); }
  catch { res.statusCode = 404; res.end('Not found'); }
}).listen(port, () => console.log(`Open http://localhost:${port} and sign in with ${process.env.APP_KEY}`));
