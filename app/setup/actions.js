'use server';
import crypto from 'node:crypto';
import { headers } from 'next/headers';
import bcrypt from 'bcryptjs';
import { pool } from '@/lib/db';
import { setupDatabase } from '@/lib/setup.mjs';
import { explainDbError } from '@/lib/dbcheck';

// One-time setup: creates tables, adds the products and the owner login.
// Works only when SETUP_KEY is set on the server AND no admin exists yet.
export async function runSetup(_prev, fd) {
  const key = process.env.SETUP_KEY || '';
  const given = String(fd.get('key') || '');
  if (key.length < 12) return { ok: false, message: 'SETUP_KEY is not set on the server (min 12 characters). See DEPLOY.md.' };
  const a = crypto.createHash('sha256').update(key).digest();
  const b = crypto.createHash('sha256').update(given).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    await new Promise((r) => setTimeout(r, 1500));
    return { ok: false, message: 'Setup key is wrong' };
  }
  const username = String(fd.get('username') || '').trim().toLowerCase();
  const name = String(fd.get('name') || '').trim().slice(0, 80) || 'Owner';
  const password = String(fd.get('password') || '');
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) return { ok: false, message: 'Username: 3–32 letters or numbers, no spaces' };
  if (password.length < 8) return { ok: false, message: 'Password must be at least 8 characters' };

  let client;
  try {
    client = await pool().connect();
  } catch (e) {
    console.error('Setup: DB connect failed', e);
    return { ok: false, message: explainDbError(e) };
  }
  try {
    const exists = await client.query(`select to_regclass('public.admins') as t`);
    if (exists.rows[0].t) {
      const n = await client.query('select count(*)::int as n from admins');
      if (n.rows[0].n > 0) return { ok: false, message: 'Setup was already done. Sign in at /admin/login.' };
    }
    await setupDatabase(client, process.cwd());
    await client.query(`insert into admins(username, name, password_hash, role) values ($1,$2,$3,'owner')`, [username, name, await bcrypt.hash(password, 12)]);
  } catch (e) {
    console.error('Setup failed', e);
    return { ok: false, message: explainDbError(e) };
  } finally {
    client.release();
  }
  return { ok: true, message: `All set! Products added and login "${username}" created. Now open /admin/login. You can remove SETUP_KEY from Vercel.` };
}

// Reset an existing login's password. Needs the SETUP_KEY, so only the shop owner can do it.
export async function resetPassword(_prev, fd) {
  const key = process.env.SETUP_KEY || '';
  const given = String(fd.get('key') || '');
  if (key.length < 12) return { ok: false, message: 'SETUP_KEY is not set on the server (min 12 characters). Add it in Netlify, then try again after the next deploy.' };
  const a = crypto.createHash('sha256').update(key).digest();
  const b = crypto.createHash('sha256').update(given).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    await new Promise((r) => setTimeout(r, 1500));
    return { ok: false, message: 'Setup key is wrong' };
  }
  const username = String(fd.get('username') || '').trim().toLowerCase();
  const password = String(fd.get('password') || '');
  if (password.length < 8) return { ok: false, message: 'New password must be at least 8 characters' };
  try {
    const r = await pool().query('update admins set password_hash = $2 where username = $1 returning username', [username, await bcrypt.hash(password, 12)]);
    if (!r.rowCount) return { ok: false, message: `No login called "${username}" was found` };
  } catch (e) {
    return { ok: false, message: explainDbError(e) };
  }
  return { ok: true, message: `Password changed for "${username}". Sign in at /admin/login. You can remove SETUP_KEY from Netlify afterwards.` };
}
