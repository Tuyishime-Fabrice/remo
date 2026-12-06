// GET /api/content: the current team, partners, projects and contact details, straight from the repository,
// with the version of each file so that publishing can tell if someone else changed it meanwhile.
import { config, readSession, send, store } from './_lib.js';

export default async function handler(req, res) {
  const c = config();
  if (!readSession(req, c)) return send(res, 401, { error: 'Your session has ended. Sign in again.' });
  try {
    const s = store(c);
    const { files, head } = await s.readData();
    const out = {};
    for (const [n, f] of Object.entries(files)) {
      if (!f) return send(res, 500, { error: `assets/data/${n}.json is missing from the repository.` });
      out[n] = { data: JSON.parse(f.text), sha: f.sha };
    }
    send(res, 200, { files: out, head, where: await s.where() });
  } catch (e) {
    console.error(e);
    send(res, 502, { error: 'The website content could not be loaded from GitHub. Try again in a minute; if it keeps happening, tell the developer.', detail: e.message });
  }
}
