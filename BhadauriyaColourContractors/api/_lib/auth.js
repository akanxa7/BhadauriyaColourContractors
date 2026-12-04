import { createHash, timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';

const COOKIE_NAME = 'admin_session';
const SESSION_SECONDS = 60 * 60; // 1 hour
const ISSUER = 'bhadauriya-site';
const AUDIENCE = 'bhadauriya-admin';

// Valid-looking bcrypt hash used so a wrong username takes as long as a wrong password (no user enumeration by timing).
const DUMMY_HASH = '$2a$12$BIPWdkry5AHOVcjqx4/GNUbipw3.FMTahov29ELSZgnu18DKRYfm';

function jwtKey() {
  const secret = process.env.JWT_SECRET || '';
  if (secret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
  return new TextEncoder().encode(secret);
}

function safeEqual(a, b) {
  const ha = createHash('sha256').update(String(a)).digest();
  const hb = createHash('sha256').update(String(b)).digest();
  return timingSafeEqual(ha, hb);
}

export async function verifyCredentials(username, password) {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  // Always run bcrypt, even when the username is wrong.
  const passwordOk = await bcrypt.compare(password, hash || DUMMY_HASH);
  const usernameOk = safeEqual(username, process.env.ADMIN_USERNAME || '');
  return Boolean(hash) && passwordOk && usernameOk;
}

export async function createSessionToken(username) {
  return new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(username)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(jwtKey());
}

// HttpOnly: JavaScript cannot read it (blocks token theft via XSS). Secure: HTTPS only.
// SameSite=Strict: never sent on cross-site requests (blocks CSRF).
export function sessionCookie(token) {
  return `${COOKIE_NAME}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}`;
}

export function clearSessionCookie() {
  return `${COOKIE_NAME}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return null;
}

// Returns the verified session payload, or null if missing/invalid/expired.
export async function getAdminSession(req) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, jwtKey(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['HS256'],
    });
    return payload.role === 'admin' ? payload : null;
  } catch {
    return null;
  }
}
