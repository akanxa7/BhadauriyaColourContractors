import { clearSessionCookie } from '../_lib/auth.js';
import { baseHeaders, methodNotAllowed, isSameOrigin } from '../_lib/http.js';

export default async function handler(req, res) {
  baseHeaders(res);
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!isSameOrigin(req)) return res.status(403).json({ error: 'Request rejected.' });
  res.setHeader('Set-Cookie', clearSessionCookie());
  return res.status(200).json({ ok: true });
}
