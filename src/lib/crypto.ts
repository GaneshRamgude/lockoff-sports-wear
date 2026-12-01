import { randomBytes, randomInt, scryptSync, createHash, createHmac, timingSafeEqual } from 'node:crypto';

export function generateToken(bytes = 32): string {
  return randomBytes(bytes).toString('hex');
}
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
export function generateNumericOtp(length = 6): string {
  if (!Number.isInteger(length) || length < 1 || length > 12) throw new RangeError('Invalid OTP length');
  return Array.from({ length }, () => String(randomInt(0, 10))).join('');
}
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + scryptSync(password, salt, 64).toString('hex');
}
export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored || !/^[a-f0-9]{32}:[a-f0-9]{128}$/i.test(stored)) return false;
  const [salt, hash] = stored.split(':');
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(hash, 'hex'));
}
export function verifyHmacSignature(payload: string, signature: string, secret: string): boolean {
  if (!secret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  return timingSafeEqual(createHmac('sha256', secret).update(payload).digest(), Buffer.from(signature, 'hex'));
}
