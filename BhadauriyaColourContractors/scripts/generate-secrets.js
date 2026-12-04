// Usage: node scripts/generate-secrets.js "YourStrongAdminPassword"
// Prints the values to paste into Vercel > Project > Settings > Environment Variables.
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';

const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Give an admin password of at least 12 characters:\n  node scripts/generate-secrets.js "your password"');
  process.exit(1);
}

console.log('ADMIN_USERNAME=choose-a-username');
console.log(`ADMIN_PASSWORD_HASH=${await bcrypt.hash(password, 12)}`);
console.log(`JWT_SECRET=${randomBytes(48).toString('base64url')}`);
console.log(`ENC_KEY=${randomBytes(32).toString('base64')}`);
