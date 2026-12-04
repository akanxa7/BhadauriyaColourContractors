import { rateLimit, resetRateLimit } from '../_lib/ratelimit.js';
import { verifyCredentials, createSessionToken, sessionCookie } from '../_lib/auth.js';
import { baseHeaders, methodNotAllowed, getClientIp, hashIp, isSameOrigin, isJson, logEvent } from '../_lib/http.js';

export default async function handler(req, res) {
  baseHeaders(res);
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!isSameOrigin(req) || !isJson(req)) return res.status(403).json({ error: 'Request rejected.' });

  try {
    const ip = hashIp(getClientIp(req));

    const limit = await rateLimit('login', ip, 5, 15 * 60); // 5 attempts / 15 min / IP (brute-force protection)
    if (!limit.allowed) {
      logEvent('login_rate_limited', { ip });
      res.setHeader('Retry-After', String(limit.retryAfter));
      return res.status(429).json({ error: 'Too many login attempts. Try again later.' });
    }

    const { username, password } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || username.length > 100 || password.length > 128) {
      return res.status(400).json({ error: 'Invalid request.' });
    }

    if (!(await verifyCredentials(username, password))) {
      logEvent('login_failed', { ip }); // generic message: do not reveal which field was wrong
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    await resetRateLimit('login', ip);
    res.setHeader('Set-Cookie', sessionCookie(await createSessionToken(username)));
    logEvent('login_success', { ip });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('login error:', err.message);
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
