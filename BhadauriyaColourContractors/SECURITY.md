# Security notes and deployment guide

React + Vite + Tailwind front end with a small serverless backend (`/api`) on Vercel.

## Security components (assignment)

| # | Component | Where it is implemented |
|---|-----------|-------------------------|
| 1 | **Authentication and session management**: bcrypt-hashed admin password, JWT in an `HttpOnly; Secure; SameSite=Strict` cookie (1 h expiry), login rate limit (5 attempts / 15 min / IP), generic error messages, constant-time checks | `api/_lib/auth.js`, `api/admin/*.js`, `src/Admin.tsx` |
| 2 | **Input validation, sanitisation and abuse protection**: server-side allow-list validation, length limits, control-character stripping, honeypot field, rate limit (5 messages / hour / IP), same-origin and JSON-only checks, output escaping by React | `api/_lib/validate.js`, `api/contact.js`, `api/_lib/http.js` |
| 3 | **Encryption and secure transport**: AES-256-GCM encryption of every enquiry before it is stored (random IV, tamper detection), HTTPS with HSTS, CSP and other security headers | `api/_lib/crypto.js`, `vercel.json` |

## Before vs after

| Area | Before | After |
|------|--------|-------|
| Contact form | `console.log` + `alert`, data went nowhere | Validated server-side, encrypted, stored, rate limited |
| Validation | HTML `required` only (bypassable) | Server-side allow-list validation |
| Authentication | None | Admin login with bcrypt + JWT cookie |
| Data at rest | Nothing stored | AES-256-GCM ciphertext only |
| Headers | None configured | CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy |
| Abuse protection | None | Rate limiting, honeypot, storage cap |

## Setup and deploy

1. `npm install` (this also updates `package-lock.json`; commit it).
2. Generate secrets: `npm run secrets -- "a-strong-admin-password"` and copy the 4 lines it prints.
3. Vercel dashboard > your project > **Storage** > add **Upstash Redis** (free tier). It adds the `KV_REST_API_*` variables automatically.
4. Vercel > **Settings > Environment Variables**: add `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, `JWT_SECRET`, `ENC_KEY` from step 2 (apply to Production, Preview and Development).
5. Push to GitHub. Vercel redeploys automatically.
6. Visit `/admin` to log in and read enquiries. Submit the contact form to test.

Local testing: copy `.env.example` to `.env.local` (put the bcrypt hash in single quotes because it contains `$`), then run `npx vercel dev`.

## Known limits (be honest in the report)

- Single admin account configured through environment variables (no self-registration).
- Rate limiting is per IP, so users behind a shared IP share a quota.
- The CSP allows inline styles (`'unsafe-inline'`) and images from images.pexels.com.
- Logout clears the cookie, but the JWT itself stays valid until it expires (1 hour).
