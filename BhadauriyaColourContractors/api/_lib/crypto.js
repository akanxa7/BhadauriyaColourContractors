import { randomBytes, createCipheriv, createDecipheriv } from 'node:crypto';

// AES-256-GCM: encrypts AND authenticates, so tampering with stored data is detected on decrypt.
function getKey() {
  const key = Buffer.from(process.env.ENC_KEY || '', 'base64');
  if (key.length !== 32) throw new Error('ENC_KEY must be 32 bytes, base64-encoded');
  return key;
}

export function encryptJson(obj) {
  const iv = randomBytes(12); // fresh random IV for every record
  const cipher = createCipheriv('aes-256-gcm', getKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(obj), 'utf8'), cipher.final()]);
  return {
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: data.toString('base64'),
  };
}

export function decryptJson(record) {
  const decipher = createDecipheriv('aes-256-gcm', getKey(), Buffer.from(record.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(record.tag, 'base64'));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(record.data, 'base64')),
    decipher.final(), // throws if the data or tag was modified
  ]);
  return JSON.parse(plain.toString('utf8'));
}
