import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
export const COOKIE = 'forty_session';
const secret = () => { const s = process.env.SESSION_SECRET; if (!s || s.length < 48) throw new Error('Configure SESSION_SECRET with at least 48 characters'); return s; };
export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':');
  if (!salt || !/^[a-f0-9]{128}$/i.test(hash || '')) return false;
  const expected = Buffer.from(hash, 'hex');
  return timingSafeEqual(scryptSync(password, salt, 64), expected);
}
export function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
}
export function validUsername(username: string) {
  const expected = Buffer.from((process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase());
  const actual = Buffer.from(username.trim().toLowerCase());
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export function createSession() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + 8 * 60 * 60 * 1000, nonce: randomBytes(16).toString('hex') })).toString('base64url');
  return `${payload}.${createHmac('sha256', secret()).update(payload).digest('base64url')}`;
}
export function validSession(token?: string) {
  if (!token) return false;
  try { const [payload, sig, extra] = token.split('.'); if (!payload || !sig || extra) return false; const expected = createHmac('sha256', secret()).update(payload).digest(); const actual = Buffer.from(sig, 'base64url'); if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return false; const data = JSON.parse(Buffer.from(payload, 'base64url').toString()); return typeof data.exp === 'number' && data.exp > Date.now() && data.exp < Date.now() + 8 * 60 * 60 * 1000 + 1000; } catch { return false; }
}
export function sessionExpiry(token?: string) {
  if (!validSession(token) || !token) return null;
  try { return JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString()).exp as number; } catch { return null; }
}
export function trustedOrigin(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  const allowed = new Set<string>();
  if (process.env.SITE_URL) allowed.add(new URL(process.env.SITE_URL).origin);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) allowed.add(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  if (process.env.VERCEL_URL) allowed.add(`https://${process.env.VERCEL_URL}`);
  if (process.env.NODE_ENV !== 'production') allowed.add(new URL(request.url).origin);
  return allowed.has(origin);
}
