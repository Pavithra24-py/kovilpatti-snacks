import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, verifySession } from './session';
import { one } from './db';

// Every admin page and action calls this, even though middleware also checks:
// the database is the source of truth (a deleted admin loses access immediately).
export async function getAdmin() {
  const jar = await cookies();
  const payload = await verifySession(jar.get(COOKIE)?.value);
  if (!payload) return null;
  return one('select id, name, username, role from admins where id = $1', [Number(payload.sub)]);
}

export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect('/admin/login');
  return admin;
}
