import { randomUUID } from 'node:crypto';
import { redis } from './_lib/redis.js';
import { rateLimit } from './_lib/ratelimit.js';
import { validateContact } from './_lib/validate.js';
import { encryptJson } from './_lib/crypto.js';
import { baseHeaders, methodNotAllowed, getClientIp, hashIp, isSameOrigin, isJson, logEvent } from './_lib/http.js';

const MAX_STORED = 500; // storage cap so the form cannot be used to fill the database

export default async function handler(req, res) {
  baseHeaders(res);
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!isSameOrigin(req) || !isJson(req)) return res.status(403).json({ error: 'Request rejected.' });

  try {
    const ip = hashIp(getClientIp(req));

    const limit = await rateLimit('contact', ip, 5, 60 * 60); // 5 messages / hour / IP
    if (!limit.allowed) {
      logEvent('contact_rate_limited', { ip });
      res.setHeader('Retry-After', String(limit.retryAfter));
      return res.status(429).json({ error: 'Too many messages. Please try again later.' });
    }

    const body = req.body;

    // Honeypot: real users never see this field, bots fill it. Pretend success, store nothing.
    if (body && typeof body.website === 'string' && body.website.length > 0) {
      logEvent('contact_honeypot', { ip });
      return res.status(200).json({ ok: true });
    }

    const result = validateContact(body);
    if (!result.ok) return res.status(400).json({ error: 'Please check the form.', fields: result.errors });

    if ((await redis.hlen('enquiries')) >= MAX_STORED) {
      return res.status(503).json({ error: 'We cannot accept messages right now. Please call us instead.' });
    }

    // Encrypt BEFORE storing: the database only ever holds ciphertext.
    const id = randomUUID();
    await redis.hset('enquiries', {
      [id]: { id, createdAt: new Date().toISOString(), ...encryptJson(result.value) },
    });

    logEvent('contact_stored', { ip });
    return res.status(201).json({ ok: true });
  } catch (err) {
    console.error('contact error:', err.message);
    return res.status(500).json({ error: 'Something went wrong. Please try again later.' });
  }
}
