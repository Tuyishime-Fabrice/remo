// Shared code for the admin portal's API (api/*.js). Files whose names start with "_" are not routes on Vercel.
//
// Settings, in Vercel: Project, Settings, Environment Variables. They are never sent to the browser.
//   ADMIN_EMAIL      the email address the editor signs in with
//   ADMIN_PASSWORD   her password, at least 12 characters
//   GITHUB_TOKEN     a fine-grained GitHub token with "Contents: Read and write" on this repository only
//   GITHUB_BRANCH    the branch Vercel publishes the live site from (Settings, Environments, Production). Default: main
//   GITHUB_REPO      owner/name. Default: Tuyishime-Fabrice/remo
//   SESSION_SECRET   optional; without it, sign-ins are signed with a key made from the password and the token
//
// For trying the portal on your own computer, ADMIN_LOCAL_DIR points at a copy of the site instead of GitHub
// (see tools/admin-dev.mjs). It is refused on Vercel.
import { createHash, createHmac, timingSafeEqual } from 'crypto';
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'fs';
import { dirname, join, resolve } from 'path';
import { execFileSync } from 'child_process';

export const DATA_FILES = ['team', 'partners', 'projects', 'site'];
export const dataPath = (name) => `assets/data/${name}.json`;
const COOKIE = 'remo_admin';
const SESSION_HOURS = 8;

export function config() {
  const env = process.env;
  const local = env.ADMIN_LOCAL_DIR && !env.VERCEL ? resolve(env.ADMIN_LOCAL_DIR) : null;
  return {
    email: (env.ADMIN_EMAIL || '').trim().toLowerCase(),
    password: env.ADMIN_PASSWORD || '',
    token: env.GITHUB_TOKEN || '',
    repo: (env.GITHUB_REPO || 'Tuyishime-Fabrice/remo').trim(),
    branch: (env.GITHUB_BRANCH || 'main').trim(),
    secret: env.SESSION_SECRET || '',
    local,
  };
}

// What is missing from the settings, in words a developer can act on.
export function configProblems(c = config()) {
  const out = [];
  if (!c.email) out.push('ADMIN_EMAIL is not set.');
  if (c.password.length < 12) out.push('ADMIN_PASSWORD is not set or is shorter than 12 characters.');
  if (!c.local && !c.token) out.push('GITHUB_TOKEN is not set.');
  return out;
}

function sessionKey(c) {
  return createHash('sha256').update(c.secret || `remo-admin\n${c.password}\n${c.token}\n${c.email}`).digest();
}
const b64url = (buf) => Buffer.from(buf).toString('base64url');

export function makeSession(c) {
  const body = b64url(JSON.stringify({ e: c.email, x: Date.now() + SESSION_HOURS * 3600e3 }));
  const sig = b64url(createHmac('sha256', sessionKey(c)).update(body).digest());
  return `${body}.${sig}`;
}

export function readSession(req, c = config()) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((x) => x.startsWith(COOKIE + '='));
  if (!raw || configProblems(c).length) return null;
  const [body, sig] = raw.slice(COOKIE.length + 1).split('.');
  if (!body || !sig) return null;
  const want = createHmac('sha256', sessionKey(c)).update(body).digest();
  const got = Buffer.from(sig, 'base64url');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString());
    return s.e === c.email && s.x > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export function sessionCookie(value, maxAge) {
  const secure = process.env.VERCEL || process.env.ADMIN_SECURE_COOKIE ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}
export const newSessionCookie = (c) => sessionCookie(makeSession(c), SESSION_HOURS * 3600);
export const clearSessionCookie = () => sessionCookie('', 0);

export function send(res, status, obj, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(obj));
}

// Every call that changes something must be a JSON POST from the portal itself. With the SameSite=Strict
// cookie this stops other sites from posting on the editor's behalf.
export function checkPost(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Use POST.' }), false;
  if (req.headers['x-remo-admin'] !== '1' || !String(req.headers['content-type'] || '').startsWith('application/json')) {
    return send(res, 400, { error: 'This request did not come from the admin portal.' }), false;
  }
  return true;
}

export function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return {};
}

export function sameText(a, b) {
  const x = createHash('sha256').update(String(a)).digest();
  const y = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(x, y);
}

export const gitBlobSha = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

// The hash build/build.mjs writes to assets/data/build.json, so the portal can tell when its change is live.
export function contentHash(texts) {
  return createHash('sha256').update(Buffer.from(DATA_FILES.map((n) => texts[n]).join('\n'), 'utf8')).digest('hex');
}

// ------------------------------------------------------------------ storage: GitHub, or a local folder

export class Conflict extends Error {}

function githubStore(c) {
  const api = process.env.GITHUB_API_URL || 'https://api.github.com';
  const headers = { Authorization: `Bearer ${c.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'remo-admin' };
  async function gh(path, init = {}) {
    const r = await fetch(api + path, { ...init, headers: { ...headers, ...(init.body ? { 'Content-Type': 'application/json' } : {}) } });
    const text = await r.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
    if (!r.ok) {
      const err = new Error(`GitHub ${init.method || 'GET'} ${path.split('?')[0]}: ${r.status} ${(data && data.message) || ''}`.trim());
      err.status = r.status;
      throw err;
    }
    return data;
  }
  async function branch() { return c.branch; }
  async function readAt(ref, path) {
    try {
      const d = await gh(`/repos/${c.repo}/contents/${path}?ref=${encodeURIComponent(ref)}`);
      if (d.content !== undefined && d.encoding === 'base64' && d.content) return { text: Buffer.from(d.content, 'base64').toString('utf8'), sha: d.sha };
      // Files over 1 MB come without content: fetch the blob.
      const blob = await gh(`/repos/${c.repo}/git/blobs/${d.sha}`);
      return { text: Buffer.from(blob.content, 'base64').toString('utf8'), sha: d.sha };
    } catch (e) {
      if (e.status === 404) return null;
      throw e;
    }
  }
  return {
    kind: 'github',
    async where() { return { repo: c.repo, branch: await branch() }; },
    async readData() {
      const ref = await branch();
      const head = await gh(`/repos/${c.repo}/git/ref/heads/${encodeURIComponent(ref)}`);
      const out = {};
      for (const n of DATA_FILES) out[n] = await readAt(head.object.sha, dataPath(n));
      return { files: out, head: head.object.sha };
    },
    // files: [{ path, buffer }], deletes: [path], expected: { path: blobSha }
    async commit({ files, deletes, expected, message }) {
      const ref = await branch();
      const head = await gh(`/repos/${c.repo}/git/ref/heads/${encodeURIComponent(ref)}`);
      const parent = await gh(`/repos/${c.repo}/git/commits/${head.object.sha}`);
      for (const [path, sha] of Object.entries(expected)) {
        const now = await readAt(head.object.sha, path);
        if ((now ? now.sha : null) !== sha) throw new Conflict(path);
      }
      const tree = [];
      for (const f of files) {
        const blob = await gh(`/repos/${c.repo}/git/blobs`, { method: 'POST', body: JSON.stringify({ content: f.buffer.toString('base64'), encoding: 'base64' }) });
        tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      for (const path of deletes) {
        if (await readAt(head.object.sha, path)) tree.push({ path, mode: '100644', type: 'blob', sha: null });
      }
      const newTree = await gh(`/repos/${c.repo}/git/trees`, { method: 'POST', body: JSON.stringify({ base_tree: parent.tree.sha, tree }) });
      const commit = await gh(`/repos/${c.repo}/git/commits`, { method: 'POST', body: JSON.stringify({ message, tree: newTree.sha, parents: [head.object.sha] }) });
      try {
        await gh(`/repos/${c.repo}/git/refs/heads/${encodeURIComponent(ref)}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha, force: false }) });
      } catch (e) {
        if (e.status === 422) throw new Conflict('branch');
        throw e;
      }
      const texts = {};
      for (const n of DATA_FILES) {
        const mine = files.find((f) => f.path === dataPath(n));
        texts[n] = mine ? mine.buffer.toString('utf8') : (await readAt(commit.sha, dataPath(n)) || { text: '' }).text;
      }
      return { commit: commit.sha, url: commit.html_url, texts };
    },
  };
}

// A copy of the site on disk, for trying the portal locally. Publishing writes the files and runs the build,
// as Vercel would.
function localStore(c) {
  const read = (path) => {
    const full = join(c.local, path);
    if (!existsSync(full)) return null;
    const buf = readFileSync(full);
    return { text: buf.toString('utf8'), sha: gitBlobSha(buf) };
  };
  return {
    kind: 'local',
    async where() { return { repo: c.local, branch: 'local' }; },
    async readData() {
      const out = {};
      for (const n of DATA_FILES) out[n] = read(dataPath(n));
      return { files: out, head: 'local' };
    },
    async commit({ files, deletes, expected }) {
      for (const [path, sha] of Object.entries(expected)) {
        const now = read(path);
        if ((now ? now.sha : null) !== sha) throw new Conflict(path);
      }
      for (const f of files) {
        const full = join(c.local, f.path);
        mkdirSync(dirname(full), { recursive: true });
        writeFileSync(full, f.buffer);
      }
      for (const p of deletes) rmSync(join(c.local, p), { force: true });
      if (!process.env.ADMIN_LOCAL_NO_BUILD) execFileSync('sh', ['tools/build.sh'], { cwd: c.local, stdio: 'ignore' });
      const texts = {};
      for (const n of DATA_FILES) texts[n] = (read(dataPath(n)) || { text: '' }).text;
      return { commit: 'local', url: null, texts };
    },
  };
}

export const store = (c = config()) => (c.local ? localStore(c) : githubStore(c));
