// Session token helpers (safe to use in middleware: no database access here).
// Admin and customer sessions use different audiences AND different keys,
// so a customer token can never be used to open the owner dashboard.
import { SignJWT, jwtVerify } from 'jose';

export const COOKIE = 'ks_admin';
export const CUSTOMER_COOKIE = 'ks_customer';

function key(purpose) {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error('SESSION_SECRET must be set (at least 32 characters)');
  return new TextEncoder().encode(`${purpose}:${s}`);
}

export async function signSession(admin) {
  return new SignJWT({ sub: String(admin.id), u: admin.username, r: admin.role })
    .setProtectedHeader({ alg: 'HS256' }).setAudience('admin').setIssuedAt().setExpirationTime('7d')
    .sign(key('admin'));
}

export async function verifySession(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key('admin'), { algorithms: ['HS256'], audience: 'admin' });
    return payload;
  } catch {
    return null;
  }
}

export async function signCustomer(c) {
  return new SignJWT({ sub: String(c.id) })
    .setProtectedHeader({ alg: 'HS256' }).setAudience('customer').setIssuedAt().setExpirationTime('90d')
    .sign(key('customer'));
}

export async function verifyCustomer(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key('customer'), { algorithms: ['HS256'], audience: 'customer' });
    return payload;
  } catch {
    return null;
  }
}
