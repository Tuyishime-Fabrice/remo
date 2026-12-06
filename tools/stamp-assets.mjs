// Adds a version to every stylesheet and script link in the HTML pages, taken from the
// file's contents: /assets/css/styles.css becomes /assets/css/styles.css?v=1a2b3c4d.
// When a file changes, its version changes, so browsers fetch the new file at once
// instead of using the copy they saved earlier.
//
// Run from the repository root after any change to a file in assets/css or assets/js,
// and after rebuilding the team pages:
//   node tools/stamp-assets.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { createHash } from 'crypto';
import { join } from 'path';

const root = new URL('../', import.meta.url).pathname;
const version = (p) => createHash('sha256').update(readFileSync(join(root, p))).digest('hex').slice(0, 10);

function pages(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules' || name === 'build' || name === 'admin') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...pages(p));
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

const seen = new Map();
let changed = 0;
for (const file of pages(root)) {
  const html = readFileSync(file, 'utf8');
  const next = html.replace(/((?:href|src)=")(\/assets\/(?:css|js)\/[^"?#]+)(?:\?v=[0-9a-f]+)?(")/g, (m, a, path, z) => {
    if (!seen.has(path)) seen.set(path, version(path.slice(1)));
    return `${a}${path}?v=${seen.get(path)}${z}`;
  });
  if (next !== html) { writeFileSync(file, next); changed++; }
}
console.log(`stamped ${[...seen].map(([p, v]) => `${p} (${v})`).join(', ')} in ${changed} pages`);
