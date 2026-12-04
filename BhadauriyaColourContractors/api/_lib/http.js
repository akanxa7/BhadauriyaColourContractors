import { createHash } from 'node:crypto';

// Headers every API response carries: never cache, never MIME-sniff.
export function baseHeaders(res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  return res.status(405).json({ error: 'Method not allowed' });
}

// Vercel overwrites x-forwarded-for / x-real-ip, so they can be trusted there.
export function getClientIp(req) {
  const real = req.headers['x-real-ip'];
  const fwd = req.headers['x-forwarded-for'];
  if (typeof real === 'string' && real) return real;
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return 'unknown';
}

// We never store raw IP addresses, only a truncated hash used as a rate-limit key.
export function hashIp(ip) {
  return createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

// Browsers always send Origin on cross-origin POST/DELETE, so a mismatch means a cross-site request.
export function isSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export function isJson(req) {
  return String(req.headers['content-type'] || '').toLowerCase().startsWith('application/json');
}

// Structured security log (visible in Vercel > Logs). Never log passwords, tokens or message bodies.
export function logEvent(type, details = {}) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), type, ...details }));
}
