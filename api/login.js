// POST /api/login { email, password }: signs the editor in with a cookie that lasts eight hours.
import { config, configProblems, checkPost, body, send, sameText, newSessionCookie } from './_lib.js';

export default async function handler(req, res) {
  if (!checkPost(req, res)) return;
  const c = config();
  const problems = configProblems(c);
  if (problems.length) return send(res, 503, { error: 'The admin portal is not set up yet. Ask the developer to finish the setup.', setup: problems });
  const { email, password } = body(req);
  const okEmail = sameText(String(email || '').trim().toLowerCase(), c.email);
  const okPassword = sameText(String(password || ''), c.password);
  if (!(okEmail && okPassword)) {
    await new Promise((r) => setTimeout(r, 1200)); // slows down guessing
    return send(res, 401, { error: 'That email and password do not match. Check them and try again.' });
  }
  send(res, 200, { email: c.email }, { 'Set-Cookie': newSessionCookie(c) });
}
