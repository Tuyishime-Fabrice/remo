// POST /api/logout: ends the session.
import { checkPost, send, clearSessionCookie } from './_lib.js';

export default async function handler(req, res) {
  if (!checkPost(req, res)) return;
  send(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie() });
}
