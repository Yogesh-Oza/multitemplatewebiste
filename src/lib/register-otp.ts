import crypto from 'crypto';
import bcrypt from 'bcryptjs';

export const DEFAULT_ADMIN_PASSWORD = 'admin123';
export const OTP_TTL_MS = 24 * 60 * 60 * 1000; // 1 day
export const UPDATE_TOKEN_TTL_MS = 24 * 60 * 60 * 1000; // 1 day

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 999999));
}

export function generateUpdateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export async function hashSecret(value: string): Promise<string> {
  return bcrypt.hash(value, 10);
}

export async function verifySecret(value: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(value, hash);
}

export function expiryFromNow(ttlMs: number): Date {
  return new Date(Date.now() + ttlMs);
}
