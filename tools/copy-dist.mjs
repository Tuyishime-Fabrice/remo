// Copies the finished site into dist/, the folder Vercel serves (outputDirectory in vercel.json).
// Only the public files go: pages, assets, robots.txt, sitemap.xml and the admin portal.
// The page builder (build/), the tools and node_modules stay out.
//   node tools/copy-dist.mjs        (npm run build runs it after the pages are built)
import { cpSync, rmSync, mkdirSync, readdirSync, existsSync } from 'fs';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
const dirs = ['assets', 'projects', 'services', 'team', 'admin'];
const files = readdirSync(root).filter((f) => f.endsWith('.html') || ['robots.txt', 'sitemap.xml', 'favicon.ico'].includes(f));
for (const f of files) cpSync(new URL(f, root), new URL(f, dist));
for (const d of dirs) if (existsSync(new URL(d, root))) cpSync(new URL(d, root), new URL(d, dist), { recursive: true });
console.log(`dist: ${files.length} root files and ${dirs.filter((d) => existsSync(new URL(d, root))).join(', ')}`);
