import crypto from 'crypto';

// Random one-time tokens. Only the SHA-256 hash is stored in MongoDB, so a database leak
// cannot be used to reset anyone's password. The raw token only ever exists in the emailed link.
export const hashToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

export function createToken() {
  const token = crypto.randomBytes(32).toString('hex'); // 64 hex characters
  return { token, hash: hashToken(token) };
}
