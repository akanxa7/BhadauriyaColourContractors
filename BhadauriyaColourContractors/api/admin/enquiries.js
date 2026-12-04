import { redis } from '../_lib/redis.js';
import { getAdminSession } from '../_lib/auth.js';
import { decryptJson } from '../_lib/crypto.js';
import { baseHeaders, methodNotAllowed, isSameOrigin, logEvent } from '../_lib/http.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function handler(req, res) {
  baseHeaders(res);
  if (req.method !== 'GET' && req.method !== 'DELETE') return methodNotAllowed(res, ['GET', 'DELETE']);

  // Authorization: every request needs a valid admin session.
  const session = await getAdminSession(req);
  if (!session) return res.status(401).json({ error: 'Not authenticated.' });

  try {
    if (req.method === 'GET') {
      const stored = (await redis.hgetall('enquiries')) || {};
      const items = [];
      for (const record of Object.values(stored)) {
        try {
          items.push({ id: record.id, createdAt: record.createdAt, ...decryptJson(record) });
        } catch {
          logEvent('decrypt_failed', { id: record?.id }); // GCM auth failure = corrupted or tampered record
        }
      }
      items.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
      return res.status(200).json({ items });
    }

    // DELETE: state-changing, so also require same-origin.
    if (!isSameOrigin(req)) return res.status(403).json({ error: 'Request rejected.' });
    const id = String(req.query?.id || '');
    if (!UUID_RE.test(id)) return res.status(400).json({ error: 'Invalid id.' });
    await redis.hdel('enquiries', id);
    logEvent('enquiry_deleted', { id });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('enquiries error:', err.message);
    return res.status(500).json({ error: 'Something went wrong.' });
  }
}
