// Session token helpers (safe to use in middleware: no database access here).
import { SignJWT, jwtVerify } from 'jose';

export const COOKIE = 'ks_admin';
function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET must be set (at least 32 characters)');
  return new TextEncoder().encode(s);
}

export async function signSession(admin) {
  return new SignJWT({ sub: String(admin.id), u: admin.username, r: admin.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret());
}

export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    return payload;
  } catch {
    return null;
  }
}
