'use server';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';
import { query, one, tx } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { COOKIE, signSession } from '@/lib/session';
import { rateLimit, clientIp } from '@/lib/ratelimit';
import { setOrderStatus, OrderError } from '@/lib/orders';
import { notifyStatusChange, sendOwnerWhatsApp } from '@/lib/notify';
import { STATUS_KEYS, SUPPLIER_STATUSES } from '@/lib/status';

const str = (fd, k, max = 500) => String(fd.get(k) ?? '').trim().slice(0, max);
const int = (fd, k) => { const n = parseInt(String(fd.get(k) ?? ''), 10); return Number.isFinite(n) ? n : null; };
const fail = (message) => ({ ok: false, message });
const done = (message = 'Saved') => ({ ok: true, message });

// ---------------- Login ----------------
let _dummy;
const dummyHash = () => (_dummy ||= bcrypt.hashSync('not-a-real-password', 12));
export async function login(_prev, fd) {
  const ip = await clientIp(await headers());
  if (!(await rateLimit(`login:${ip}`, 8, 900))) return fail('Too many attempts. Please wait 15 minutes.');
  const username = str(fd, 'username', 40).toLowerCase();
  const password = String(fd.get('password') ?? '');
  const admin = await one('select * from admins where username = $1', [username]);
  // Compare against a dummy hash when the user does not exist, so timing doesn't reveal valid usernames.
  const ok = await bcrypt.compare(password, admin?.password_hash || dummyHash());
  if (!admin || !ok) return fail('Wrong username or password');
  const jar = await cookies();
  jar.set(COOKIE, await signSession(admin), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 7,
  });
  redirect('/admin');
}

export async function logout() {
  const jar = await cookies();
  jar.delete(COOKIE);
  redirect('/admin/login');
}

// ---------------- Orders ----------------
export async function changeStatus(_prev, fd) {
  const admin = await requireAdmin();
  const id = int(fd, 'orderId');
  const status = str(fd, 'status', 40);
  if (!STATUS_KEYS.includes(status)) return fail('Choose a status');
  try {
    await setOrderStatus(id, status, { note: str(fd, 'note', 300), by: admin.username });
  } catch (e) {
    if (e instanceof OrderError) return fail(e.message);
    throw e;
  }
  revalidatePath(`/admin/orders/${id}`);
  return done('Status updated');
}

export async function acceptOrder(fd) {
  const admin = await requireAdmin();
  const id = int(fd, 'orderId');
  try { await setOrderStatus(id, 'confirmed', { by: admin.username }); } catch (e) { if (!(e instanceof OrderError)) throw e; }
  revalidatePath('/admin', 'layout');
}

export async function rejectOrder(fd) {
  const admin = await requireAdmin();
  const id = int(fd, 'orderId');
  const reason = str(fd, 'reason', 200) || 'Sorry, we could not take this order.';
  try { await setOrderStatus(id, 'cancelled', { note: reason, by: admin.username }); } catch (e) { if (!(e instanceof OrderError)) throw e; }
  revalidatePath('/admin', 'layout');
}

export async function saveOrderDetails(_prev, fd) {
  await requireAdmin();
  const id = int(fd, 'orderId');
  const tracking = str(fd, 'tracking_number', 80) || null;
  const courier = str(fd, 'courier', 60) || null;
  const pay = str(fd, 'payment_status', 10) === 'paid' ? 'paid' : 'pending';
  await query(
    `update orders set internal_notes = $2, tracking_number = $3, courier = $4, payment_status = $5, updated_at = now() where id = $1`,
    [id, str(fd, 'internal_notes', 2000), tracking, courier, pay]);
  revalidatePath(`/admin/orders/${id}`);
  return done('Saved');
}

export async function markSeen(fd) {
  await requireAdmin();
  await query('update orders set seen_by_admin = true where id = $1', [int(fd, 'orderId')]);
}

// ---------------- Supplier ----------------
export async function createSupplierOrder(_prev, fd) {
  const admin = await requireAdmin();
  const orderIds = fd.getAll('orderIds').map((x) => parseInt(x, 10)).filter(Number.isInteger);
  if (!orderIds.length) return fail('Select at least one order');
  const supplierId = int(fd, 'supplierId');
  const expected = str(fd, 'expected_date', 10) || null;
  const changed = [];
  const so = await tx(async (db) => {
    const rows = (await db.query(
      `select id from orders where id = any($1::int[]) and status = 'confirmed' and supplier_order_id is null for update`, [orderIds])).rows;
    if (!rows.length) throw new OrderError('These orders were already sent to the supplier');
    const ids = rows.map((r) => r.id);
    const n = (await db.query(`select nextval('supplier_order_code_seq') as n`)).rows[0].n;
    const code = 'SO-' + String(n).padStart(3, '0');
    const s = (await db.query(
      `insert into supplier_orders(code, supplier_id, expected_date, supplier_note) values ($1,$2,$3,$4) returning *`,
      [code, supplierId, expected, str(fd, 'supplier_note', 500)])).rows[0];
    // One line per product AND pack size: different weights are never mixed.
    await db.query(
      `insert into supplier_order_lines(supplier_order_id, product_id, variant_id, product_name, weight_grams, packets_required)
       select $1, max(i.product_id), i.variant_id, i.product_name, i.weight_grams, sum(i.quantity)
       from order_items i where i.order_id = any($2::int[])
       group by i.variant_id, i.product_name, i.weight_grams`, [s.id, ids]);
    await db.query('update orders set supplier_order_id = $1 where id = any($2::int[])', [s.id, ids]);
    for (const id of ids) {
      const r = await setOrderStatus(id, 'supplier_ordered', { by: admin.username, db });
      if (r.changed) changed.push({ ...r.order, prev: r.prev });
    }
    return s;
  }).catch((e) => { if (e instanceof OrderError) return { error: e.message }; throw e; });
  if (so.error) return fail(so.error);
  for (const o of changed) await notifyStatusChange(o, 'supplier_ordered', '', o.prev);
  redirect(`/admin/supplier/${so.id}`);
}

// Supplier order status moves the linked customer orders forward too.
const ORDER_STATUS_FOR = { confirmed: 'supplier_processing', shipped: 'supplier_processing', received: 'ready' };

export async function updateSupplierOrder(_prev, fd) {
  const admin = await requireAdmin();
  const id = int(fd, 'id');
  const status = str(fd, 'status', 20);
  if (!SUPPLIER_STATUSES.some((s) => s.key === status)) return fail('Choose a status');
  const expected = str(fd, 'expected_date', 10) || null;
  const note = str(fd, 'supplier_note', 500);
  const lines = await query('select id from supplier_order_lines where supplier_order_id = $1', [id]);
  const changed = [];
  await tx(async (db) => {
    await db.query(
      `update supplier_orders set status = $2, expected_date = $3, supplier_note = $4, updated_at = now(),
         received_at = case when $2 = 'received' then coalesce(received_at, now()) else received_at end where id = $1`,
      [id, status, expected, note]);
    for (const l of lines) {
      const raw = fd.get(`received_${l.id}`);
      const v = raw === null || raw === '' ? null : Math.max(0, parseInt(raw, 10) || 0);
      await db.query('update supplier_order_lines set packets_received = $2 where id = $1', [l.id, v]);
    }
    if (status === 'cancelled') {
      // Unlink so these orders show up in the buying list again.
      const os = (await db.query(`select id from orders where supplier_order_id = $1 and status in ('supplier_ordered','supplier_processing')`, [id])).rows;
      await db.query(`update orders set supplier_order_id = null where supplier_order_id = $1 and status in ('supplier_ordered','supplier_processing')`, [id]);
      for (const o of os) await setOrderStatus(o.id, 'confirmed', { by: admin.username, db, note: '' });
      return;
    }
    const target = ORDER_STATUS_FOR[status];
    if (target) {
      const os = (await db.query(`select id, status from orders where supplier_order_id = $1 and status in ('supplier_ordered','supplier_processing')`, [id])).rows;
      for (const o of os) {
        if (o.status === target) continue;
        const r = await setOrderStatus(o.id, target, { by: admin.username, db });
        if (r.changed) changed.push({ ...r.order, prev: r.prev });
      }
    }
  });
  for (const o of changed) await notifyStatusChange(o, o.status, '', o.prev);
  revalidatePath(`/admin/supplier/${id}`);
  return done(changed.length ? `Saved · ${changed.length} customer orders moved to the next status` : 'Saved');
}

export async function saveSupplier(_prev, fd) {
  await requireAdmin();
  const id = int(fd, 'id');
  const name = str(fd, 'name', 120);
  if (!name) return fail('Name is required');
  const phone = str(fd, 'phone', 20).replace(/[^\d+]/g, '');
  if (id) await query('update suppliers set name=$2, phone=$3, notes=$4 where id=$1', [id, name, phone, str(fd, 'notes', 500)]);
  else await query('insert into suppliers(name, phone, notes) values ($1,$2,$3)', [name, phone, str(fd, 'notes', 500)]);
  revalidatePath('/admin/supplier');
  return done('Supplier saved');
}

// ---------------- Products ----------------
const slugify = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'product';

export async function saveProduct(_prev, fd) {
  await requireAdmin();
  const id = int(fd, 'id');
  const name = str(fd, 'name', 80);
  if (name.length < 2) return fail('Product name is required');
  const category = str(fd, 'category', 20) === 'sweets' ? 'sweets' : 'savouries';

  // Variants arrive as parallel lists: v_id[], v_grams[], v_price[], v_available[] (checkbox values are variant row keys)
  const keys = fd.getAll('v_key').map(String);
  const avail = new Set(fd.getAll('v_available').map(String));
  const variants = [];
  for (const k of keys) {
    const grams = parseInt(fd.get(`v_grams_${k}`), 10);
    const price = parseInt(fd.get(`v_price_${k}`), 10);
    const vid = parseInt(fd.get(`v_id_${k}`), 10);
    if (!grams && !price) continue;
    if (!(grams > 0 && grams <= 20000)) return fail('Each pack size needs a weight in grams (e.g. 200)');
    if (!(price > 0 && price <= 100000)) return fail('Each pack size needs a price in rupees');
    variants.push({ id: Number.isInteger(vid) ? vid : null, grams, price, available: avail.has(k) });
  }
  if (!variants.length) return fail('Add at least one pack size with a price');
  if (new Set(variants.map((v) => v.grams)).size !== variants.length) return fail('Two pack sizes have the same weight');

  let imageId;
  const file = fd.get('image');
  if (file && typeof file === 'object' && file.size > 0) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return fail('Photo must be JPG, PNG or WebP');
    if (file.size > 3 * 1024 * 1024) return fail('Photo is too large (max 3 MB)');
    const buf = Buffer.from(await file.arrayBuffer());
    imageId = (await one('insert into images(mime, data) values ($1,$2) returning id', [file.type, buf])).id;
  }

  const fields = [name, str(fd, 'subtitle', 60), str(fd, 'description', 2000), str(fd, 'ingredients', 1000), category,
    fd.get('is_active') === 'on', fd.get('is_featured') === 'on', fd.get('is_bestseller') === 'on', fd.get('is_new') === 'on',
    int(fd, 'sort_order') ?? 0];

  const pid = await tx(async (db) => {
    let productId = id;
    if (id) {
      await db.query(
        `update products set name=$2, subtitle=$3, description=$4, ingredients=$5, category=$6, is_active=$7, is_featured=$8,
           is_bestseller=$9, is_new=$10, sort_order=$11, updated_at=now() ${imageId ? ', image_id = $12' : ''} where id=$1`,
        imageId ? [id, ...fields, imageId] : [id, ...fields]);
    } else {
      let slug = slugify(name);
      if ((await db.query('select 1 from products where slug=$1', [slug])).rows.length) slug += '-' + Date.now().toString(36);
      const supplier = (await db.query('select id from suppliers order by id limit 1')).rows[0];
      productId = (await db.query(
        `insert into products(name, subtitle, description, ingredients, category, is_active, is_featured, is_bestseller, is_new, sort_order, slug, image_id, supplier_id)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`,
        [...fields, slug, imageId || null, supplier?.id || null])).rows[0].id;
    }
    const existing = (await db.query('select id from variants where product_id=$1', [productId])).rows.map((r) => r.id);
    const keep = new Set();
    // Two-step weight update avoids clashing with the unique (product, weight) rule while sizes are swapped.
    for (const v of variants) if (v.id && existing.includes(v.id)) await db.query('update variants set weight_grams = 1000000 + id where id=$1', [v.id]);
    for (const [i, v] of variants.entries()) {
      if (v.id && existing.includes(v.id)) {
        await db.query('update variants set weight_grams=$2, price=$3, is_available=$4, sort_order=$5 where id=$1', [v.id, v.grams, v.price, v.available, i]);
        keep.add(v.id);
      }
    }
    for (const vid of existing.filter((x) => !keep.has(x))) await db.query('delete from variants where id=$1', [vid]);
    for (const [i, v] of variants.entries()) {
      if (!(v.id && existing.includes(v.id))) {
        await db.query('insert into variants(product_id, weight_grams, price, is_available, sort_order) values ($1,$2,$3,$4,$5)', [productId, v.grams, v.price, v.available, i]);
      }
    }
    return productId;
  });
  revalidatePath('/', 'layout');
  if (!id) redirect(`/admin/products/${pid}?saved=1`);
  return done('Product saved. Customers see the change straight away.');
}

export async function deleteProduct(fd) {
  await requireAdmin();
  const id = int(fd, 'id');
  const used = await one('select 1 from order_items where product_id = $1 limit 1', [id]);
  if (used) await query('update products set is_active = false, updated_at = now() where id = $1', [id]);
  else await query('delete from products where id = $1', [id]);
  revalidatePath('/', 'layout');
  redirect('/admin/products');
}

// ---------------- Settings & admins ----------------
const SETTING_KEYS = ['shop_name', 'whatsapp_number', 'upi_id', 'upi_name', 'delivery_fee', 'free_delivery_above', 'processing_text', 'delivery_area', 'offer_text', 'max_qty_per_item'];

export async function saveSettings(_prev, fd) {
  const admin = await requireAdmin();
  if (admin.role !== 'owner') return fail('Only the owner can change settings');
  const v = Object.fromEntries(SETTING_KEYS.map((k) => [k, str(fd, k, 300)]));
  v.whatsapp_number = v.whatsapp_number.replace(/\D/g, '');
  if (v.whatsapp_number.length === 10) v.whatsapp_number = '91' + v.whatsapp_number;
  if (!/^91[6-9]\d{9}$/.test(v.whatsapp_number)) return fail('WhatsApp number should be a 10-digit Indian mobile number');
  for (const k of ['delivery_fee', 'free_delivery_above', 'max_qty_per_item']) {
    if (!/^\d{1,6}$/.test(v[k])) return fail('Delivery fee, free delivery amount and max packets must be whole numbers');
  }
  if (v.upi_id && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(v.upi_id)) return fail('UPI ID looks incorrect (example: name@okaxis)');
  for (const [k, val] of Object.entries(v)) {
    await query('insert into settings(key, value) values ($1,$2) on conflict (key) do update set value = excluded.value', [k, val]);
  }
  revalidatePath('/', 'layout');
  return done('Settings saved');
}

export async function saveOwnerAlert(_prev, fd) {
  const admin = await requireAdmin();
  if (admin.role !== 'owner') return fail('Only the owner can change this');
  let phone = str(fd, 'owner_alert_phone', 20).replace(/\D/g, '');
  if (phone.length === 12 && phone.startsWith('91')) phone = phone.slice(2);
  const apikey = str(fd, 'callmebot_apikey', 60).replace(/\s/g, '');
  if (phone && !/^[6-9]\d{9}$/.test(phone)) return fail('Enter the 10-digit WhatsApp number that activated the alert bot');
  if (apikey && !/^[A-Za-z0-9_-]{3,60}$/.test(apikey)) return fail('The API key looks incorrect: copy just the number/code the bot sent');
  for (const [k, v] of [['owner_alert_phone', phone], ['callmebot_apikey', apikey]]) {
    await query('insert into settings(key, value) values ($1,$2) on conflict (key) do update set value = excluded.value', [k, v]);
  }
  if (!phone || !apikey) return done('Saved. WhatsApp alerts are off (fill both boxes to turn them on).');
  {
    try {
      await sendOwnerWhatsApp('Kovilpatti Snacks: WhatsApp order alerts are now ON. You will get a message like this for every new order.');
      return done('Saved, and a test message was sent. Check WhatsApp (it can take up to a minute).');
    } catch (e) {
      return fail('Saved, but the test message failed: ' + String(e.message || e).slice(0, 200));
    }
  }
}

export async function resetCustomerPassword(_prev, fd) {
  await requireAdmin();
  const id = int(fd, 'id');
  const password = String(fd.get('password') ?? '');
  if (password.length < 6) return fail('Password must be at least 6 characters');
  const r = await one('update customers set password_hash = $2 where id = $1 and password_hash is not null returning phone', [id, await bcrypt.hash(password, 12)]);
  if (!r) return fail('Customer account not found');
  return done(`Done. Tell the customer to log in with this password and change it in My account.`);
}

export async function addAdmin(_prev, fd) {
  const admin = await requireAdmin();
  if (admin.role !== 'owner') return fail('Only the owner can add staff');
  const username = str(fd, 'username', 32).toLowerCase();
  const name = str(fd, 'name', 80) || username;
  const password = String(fd.get('password') ?? '');
  const role = str(fd, 'role', 10) === 'owner' ? 'owner' : 'staff';
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) return fail('Username: 3–32 letters/numbers');
  if (password.length < 8) return fail('Password must be at least 8 characters');
  const exists = await one('select 1 from admins where username=$1', [username]);
  if (exists) return fail('That username is taken');
  await query('insert into admins(username, name, password_hash, role) values ($1,$2,$3,$4)', [username, name, await bcrypt.hash(password, 12), role]);
  revalidatePath('/admin/settings');
  return done(`Login created for ${username}`);
}

export async function removeAdmin(fd) {
  const admin = await requireAdmin();
  const id = int(fd, 'id');
  if (admin.role !== 'owner' || id === admin.id) return;
  await query('delete from admins where id=$1', [id]);
  revalidatePath('/admin/settings');
}

export async function changePassword(_prev, fd) {
  const admin = await requireAdmin();
  const row = await one('select password_hash from admins where id=$1', [admin.id]);
  if (!(await bcrypt.compare(String(fd.get('current') ?? ''), row.password_hash))) return fail('Current password is wrong');
  const next = String(fd.get('next') ?? '');
  if (next.length < 8) return fail('New password must be at least 8 characters');
  await query('update admins set password_hash=$2 where id=$1', [admin.id, await bcrypt.hash(next, 12)]);
  return done('Password changed');
}
