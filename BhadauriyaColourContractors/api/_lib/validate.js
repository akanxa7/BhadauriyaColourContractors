// Allow-list validation for the contact form. Runs on the server, so it cannot be bypassed from the browser.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u;
// Control characters except tab, newline and carriage return.
const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

const clean = (v) => (typeof v === 'string' ? v.replace(CONTROL_RE, '').trim() : '');

export function validateContact(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, errors: { form: 'Invalid request.' } };
  }
  const name = clean(body.name);
  const email = clean(body.email).toLowerCase();
  const message = clean(body.message);
  const errors = {};

  if (name.length < 2 || name.length > 100 || !NAME_RE.test(name)) {
    errors.name = 'Name must be 2–100 characters and contain only letters, spaces, . \' or -.';
  }
  if (email.length > 254 || !EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (message.length < 10 || message.length > 2000) {
    errors.message = 'Message must be between 10 and 2000 characters.';
  }

  return Object.keys(errors).length
    ? { ok: false, errors }
    : { ok: true, value: { name, email, message } };
}
