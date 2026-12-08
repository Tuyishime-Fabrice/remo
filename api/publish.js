// POST /api/publish { data: { team?, partners?, projects?, site? }, versions: { team: sha, ... },
//                     uploads: [{ path, base64 }], deletes: [path], summary }
// Checks everything, then saves it to the repository as one commit. Vercel then rebuilds the site.
import { config, readSession, checkPost, body, send, store, Conflict, dataPath, contentHash, gitBlobSha, DATA_FILES } from './_lib.js';
import { CHECK, upload, deletable, Invalid } from './_validate.js';

export default async function handler(req, res) {
  if (!checkPost(req, res)) return;
  const c = config();
  const session = readSession(req, c);
  if (!session) return send(res, 401, { error: 'Your session has ended. Sign in again; your changes are kept on this computer.' });
  const b = body(req);
  try {
    const s = store(c);
    const files = [];
    const expected = {};
    const saved = {};
    const current = (await s.readData()).files;
    for (const [name, doc] of Object.entries(b.data || {})) {
      if (!CHECK[name]) throw new Invalid(`Unknown content: ${name}.`);
      if (!b.versions || !b.versions[name]) throw new Invalid('Reload the page and try again.');
      const clean = CHECK[name](doc);
      clean._readme = JSON.parse(current[name].text)._readme; // the developer's note stays as it is
      if (!clean._readme) delete clean._readme;
      saved[name] = clean;
      files.push({ path: dataPath(name), buffer: Buffer.from(JSON.stringify(clean, null, 2) + '\n', 'utf8') });
      expected[dataPath(name)] = b.versions[name];
    }
    const uploads = Array.isArray(b.uploads) ? b.uploads : [];
    if (uploads.length > 20) throw new Invalid('Too many files at once. Publish in smaller steps.');
    for (const u of uploads) files.push({ path: String(u.path), buffer: upload(String(u.path), u.base64) });
    const deletes = (Array.isArray(b.deletes) ? b.deletes : []).map(String).filter(deletable).filter((p) => !files.some((f) => f.path === p));
    if (!files.length && !deletes.length) throw new Invalid('There is nothing to publish.');
    const summary = String(b.summary || '').replace(/[\r\n]+/g, ' ').slice(0, 200).trim();
    const message = `Website update from the admin portal${summary ? ': ' + summary : ''}`;
    const result = await s.commit({ files, deletes, expected, message });
    send(res, 200, {
      commit: result.commit,
      url: result.url,
      contentHash: contentHash(result.texts),
      data: saved,
      versions: Object.fromEntries(DATA_FILES.map((n) => [n, files.find((f) => f.path === dataPath(n))]).filter(([, f]) => f).map(([n, f]) => [n, gitBlobSha(f.buffer)])),
    });
  } catch (e) {
    if (e instanceof Invalid) return send(res, 400, { error: e.message });
    if (e instanceof Conflict) return send(res, 409, { error: 'Someone else published a change while you were editing. Reload to get the latest version, then make your change again.' });
    console.error(e);
    // GitHub refused the token: say so, so the developer knows what to fix.
    if (e.status === 401) return send(res, 502, { error: 'Publishing failed: the GitHub token saved in Vercel is not valid or has expired. Nothing was changed. Tell the developer.', detail: e.message });
    if (e.status === 403 || e.status === 404) return send(res, 502, { error: `Publishing failed: the GitHub token saved in Vercel can read the website but not save to it. Nothing was changed. Tell the developer: the token needs Contents set to Read and write on ${c.repo}.`, detail: e.message });
    send(res, 502, { error: 'Publishing failed. Nothing was changed. Try again in a minute; if it keeps happening, tell the developer.', detail: e.message });
  }
}
