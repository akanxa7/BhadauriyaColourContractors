import { redis } from './redis.js';

// Fixed-window counter per (scope, hashed IP).
export async function rateLimit(scope, ipHash, limit, windowSec) {
  const key = `rl:${scope}:${ipHash}`;
  const count = await redis.incr(key);
  let ttl = await redis.ttl(key);
  if (ttl < 0) {
    await redis.expire(key, windowSec); // make sure a counter can never become permanent
    ttl = windowSec;
  }
  return { allowed: count <= limit, retryAfter: ttl };
}

export async function resetRateLimit(scope, ipHash) {
  await redis.del(`rl:${scope}:${ipHash}`);
}
