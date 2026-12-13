'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';
import { query, one, tx } from '@/lib/db';
import { rateLimit, clientIp } from '@/lib/ratelimit';
import { ensureCustomerSchema, getCustomer, startCustomerSession, endCustomerSession } from '@/lib/customer';

const str = (fd, k, max = 200) => String(fd.get(k) ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const phoneOf = (fd) => String(fd.get('phone') ?? '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
const safeNext = (fd) => { const n = String(fd.get('next') || '/account'); return n.startsWith('/') && !n.startsWith('//') ? n : '/account'; };
let _dummy;
const dummyHash = () => (_dummy ||= bcrypt.hashSync('not-a-real-password', 10));

export async function customerLogin(_prev, fd) {
  await ensureCustomerSchema();
  const phone = phoneOf(fd);
  const ip = await clientIp(await headers());
  if (!(await rateLimit(`clogin:${ip}`, 10, 900)) || !(await rateLimit(`clogin-phone:${phone}`, 8, 900))) {
    return { ok: false, message: 'Too many attempts. Please wait 15 minutes and try again.' };
  }
  const c = await one('select id, password_hash from customers where phone = $1', [phone]);
  const ok = await bcrypt.compare(String(fd.get('password') ?? ''), c?.password_hash || dummyHash());
  if (!c?.password_hash || !ok) return { ok: false, message: 'Wrong mobile number or password' };
  await startCustomerSession(c);
  redirect(safeNext(fd));
}

export async function customerRegister(_prev, fd) {
  await ensureCustomerSchema();
  const ip = await clientIp(await headers());
  if (!(await rateLimit(`creg:${ip}`, 6, 900))) return { ok: false, message: 'Too many attempts. Please wait 15 minutes and try again.' };
  const name = str(fd, 'name', 80);
  const phone = phoneOf(fd);
  const password = String(fd.get('password') ?? '');
  const email = str(fd, 'email', 120).toLowerCase() || null;
  if (name.length < 2) return { ok: false, message: 'Please enter your name' };
  if (!/^[6-9]\d{9}$/.test(phone)) return { ok: false, message: 'Enter a valid 10-digit mobile number' };
  if (password.length < 6) return { ok: false, message: 'Password must be at least 6 characters' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, message: 'Email looks incorrect' };

  const existing = await one('select id, password_hash from customers where phone = $1', [phone]);
  if (existing?.password_hash) return { ok: false, message: 'An account with this mobile number already exists. Please log in.' };
  const pastOrders = existing ? await query('select code from orders where customer_id = $1 or customer_phone = $2', [existing.id, phone]) : [];
  if (pastOrders.length) {
    // Protects past orders: only someone who knows one of this number's order IDs can claim it.
    const code = str(fd, 'order_code', 20).toUpperCase().replace(/\s/g, '');
    if (!code) return { ok: false, needsOrderCode: true, message: 'This mobile number has ordered before. To protect those orders, enter one of its order IDs (e.g. KS-1001). You can find it in the order WhatsApp message or on the order page.' };
    if (!pastOrders.some((o) => o.code === code)) return { ok: false, needsOrderCode: true, message: 'That order ID does not match this mobile number.' };
  }
  const hash = await bcrypt.hash(password, 12);
  const c = await tx(async (db) => {
    const row = (await db.query(
      `insert into customers(phone, name, email, password_hash) values ($1,$2,$3,$4)
       on conflict (phone) do update set name = excluded.name, email = coalesce(excluded.email, customers.email), password_hash = excluded.password_hash, updated_at = now()
       returning id`, [phone, name, email, hash])).rows[0];
    // Bring over the address from their latest order as a saved address.
    const has = (await db.query('select 1 from customer_addresses where customer_id = $1 limit 1', [row.id])).rows.length;
    if (!has) {
      const last = (await db.query('select address_line, area, pincode from orders where customer_phone = $1 order by created_at desc limit 1', [phone])).rows[0];
      if (last) await db.query("insert into customer_addresses(customer_id, label, address_line, area, pincode, is_default) values ($1,'Home',$2,$3,$4,true)", [row.id, last.address_line, last.area, last.pincode]);
    }
    await db.query('update orders set customer_id = $1 where customer_phone = $2 and customer_id is null', [row.id, phone]);
    return row;
  });
  await startCustomerSession(c);
  redirect(safeNext(fd));
}

export async function customerLogout() {
  await endCustomerSession();
  redirect('/account');
}

function validAddress(fd) {
  const label = str(fd, 'label', 20) || 'Home';
  const addressLine = str(fd, 'address_line', 200);
  const area = str(fd, 'area', 80);
  const pincode = String(fd.get('pincode') ?? '').replace(/\D/g, '');
  if (addressLine.length < 5) return { error: 'Please enter house / flat and street' };
  if (area.length < 2) return { error: 'Please enter the area' };
  if (!/^6\d{5}$/.test(pincode)) return { error: 'Enter a valid 6-digit pincode' };
  return { label, addressLine, area, pincode };
}

export async function saveAddress(_prev, fd) {
  const c = await getCustomer();
  if (!c) redirect('/account');
  const a = validAddress(fd);
  if (a.error) return { ok: false, message: a.error };
  const id = parseInt(fd.get('id'), 10);
  const makeDefault = fd.get('is_default') === 'on';
  const res = await tx(async (db) => {
    const count = (await db.query('select count(*)::int as n from customer_addresses where customer_id = $1', [c.id])).rows[0].n;
    if (!id && count >= 10) throw new Error('max');
    if (makeDefault || count === 0) await db.query('update customer_addresses set is_default = false where customer_id = $1', [c.id]);
    if (id) {
      await db.query(
        `update customer_addresses set label=$3, address_line=$4, area=$5, pincode=$6, is_default = is_default or $7 where id=$1 and customer_id=$2`,
        [id, c.id, a.label, a.addressLine, a.area, a.pincode, makeDefault]);
    } else {
      await db.query(
        'insert into customer_addresses(customer_id, label, address_line, area, pincode, is_default) values ($1,$2,$3,$4,$5,$6)',
        [c.id, a.label, a.addressLine, a.area, a.pincode, makeDefault || count === 0]);
    }
  }).catch((e) => { if (e.message === 'max') return 'max'; throw e; });
  if (res === 'max') return { ok: false, message: 'You can save up to 10 addresses. Delete one to add another.' };
  revalidatePath('/account');
  revalidatePath('/checkout');
  return { ok: true, message: 'Address saved' };
}

export async function deleteAddress(fd) {
  const c = await getCustomer();
  if (!c) redirect('/account');
  const id = parseInt(fd.get('id'), 10);
  const row = await one('delete from customer_addresses where id = $1 and customer_id = $2 returning is_default', [id, c.id]);
  if (row?.is_default) {
    await query('update customer_addresses set is_default = true where id = (select id from customer_addresses where customer_id = $1 order by id limit 1)', [c.id]);
  }
  revalidatePath('/account');
}

export async function makeDefaultAddress(fd) {
  const c = await getCustomer();
  if (!c) redirect('/account');
  const id = parseInt(fd.get('id'), 10);
  await tx(async (db) => {
    const own = (await db.query('select 1 from customer_addresses where id = $1 and customer_id = $2', [id, c.id])).rows.length;
    if (!own) return;
    await db.query('update customer_addresses set is_default = (id = $1) where customer_id = $2', [id, c.id]);
  });
  revalidatePath('/account');
}

export async function updateProfile(_prev, fd) {
  const c = await getCustomer();
  if (!c) redirect('/account');
  const name = str(fd, 'name', 80);
  const email = str(fd, 'email', 120).toLowerCase() || null;
  if (name.length < 2) return { ok: false, message: 'Please enter your name' };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, message: 'Email looks incorrect' };
  await query('update customers set name = $2, email = $3, updated_at = now() where id = $1', [c.id, name, email]);
  revalidatePath('/account');
  return { ok: true, message: 'Saved' };
}

export async function customerChangePassword(_prev, fd) {
  const c = await getCustomer();
  if (!c) redirect('/account');
  const row = await one('select password_hash from customers where id = $1', [c.id]);
  if (!(await bcrypt.compare(String(fd.get('current') ?? ''), row.password_hash))) return { ok: false, message: 'Current password is wrong' };
  const next = String(fd.get('next') ?? '');
  if (next.length < 6) return { ok: false, message: 'New password must be at least 6 characters' };
  await query('update customers set password_hash = $2 where id = $1', [c.id, await bcrypt.hash(next, 12)]);
  return { ok: true, message: 'Password changed' };
}
