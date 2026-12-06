// Try the admin portal on your own computer, without GitHub or Vercel.
//
//   cp -r . /tmp/remo-copy                 (a copy of the site the portal may change)
//   ADMIN_LOCAL_DIR=/tmp/remo-copy ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long password' node tools/admin-dev.mjs
//
// Then open http://localhost:8787/admin. Publishing writes into the copy and rebuilds it, as Vercel would;
// the site pages are served from the copy's dist/ folder. The portal itself is served from this checkout.
import { createServer } from 'http';
import { readFileSync, existsSync, statSync } from 'fs';
import { join, extname, normalize } from 'path';

const port = Number(process.env.PORT || 8787);
const here = new URL('../', import.meta.url).pathname;
const copy = process.env.ADMIN_LOCAL_DIR;
if (!copy) {
  console.error('Set ADMIN_LOCAL_DIR to a copy of the site. See the top of this file.');
  process.exit(1);
}
const routes = {};
for (const name of ['login', 'logout', 'session', 'content', 'publish']) routes[name] = (await import(`../api/${name}.js`)).default;

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.pdf': 'application/pdf', '.xml': 'application/xml', '.txt': 'text/plain' };

// The portal gets the same security headers as on Vercel (vercel.json), so problems show up here too.
const adminHeaders = (JSON.parse(readFileSync(join(here, 'vercel.json'), 'utf8')).headers || []).find((h) => h.source === '/admin/(.*)');

function file(res, full) {
  res.setHeader('Content-Type', TYPES[extname(full)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  res.end(readFileSync(full));
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const api = url.pathname.match(/^\/api\/([a-z]+)$/);
  if (api && routes[api[1]]) {
    let raw = '';
    for await (const chunk of req) raw += chunk;
    try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
    return routes[api[1]](req, res);
  }
  const p = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
  const isAdmin = p === '/admin' || p.startsWith('/admin/');
  if (isAdmin && adminHeaders) for (const h of adminHeaders.headers) res.setHeader(h.key, h.value);
  const roots = isAdmin ? [here] : [join(copy, 'dist')];
  for (const root of roots) {
    const base = join(root, p);
    for (const cand of [base, base + '.html', join(base, 'index.html')]) {
      if (existsSync(cand) && statSync(cand).isFile()) return file(res, cand);
    }
  }
  res.statusCode = 404;
  const nf = join(copy, 'dist', '404.html');
  if (existsSync(nf)) return file(res, nf);
  res.end('Not found');
}).listen(port, () => console.log(`Admin portal: http://localhost:${port}/admin`));
