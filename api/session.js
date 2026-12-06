// GET /api/session: who is signed in, if anyone, and whether the portal is set up.
import { config, configProblems, readSession, send } from './_lib.js';

export default async function handler(req, res) {
  const c = config();
  const problems = configProblems(c);
  if (problems.length) return send(res, 503, { error: 'The admin portal is not set up yet. Ask the developer to finish the setup.', setup: problems });
  const s = readSession(req, c);
  if (!s) return send(res, 401, { error: 'Not signed in.' });
  send(res, 200, { email: s.e });
}
