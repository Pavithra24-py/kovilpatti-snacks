import crypto from 'node:crypto';
import { query, one, tx } from './db';
import { getSettings, deliveryFeeFor } from './settings';
import { notifyNewOrder, notifyStatusChange, notifyCustomerCancelled } from './notify';
import { STATUS_KEYS, canCancel, customerStepKey, customerCanCancel } from './status';

const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

export class OrderError extends Error {}

export function validateCustomer(c) {
  const name = clean(c.name, 80);
  const phone = String(c.phone ?? '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
  const email = clean(c.email, 120).toLowerCase();
  const addressLine = clean(c.addressLine, 200);
  const area = clean(c.area, 80);
  const pincode = String(c.pincode ?? '').replace(/\D/g, '');
  const instructions = clean(c.instructions, 400);
  const paymentMethod = c.paymentMethod === 'upi' ? 'upi' : 'cod';
  const errors = {};
  if (name.length < 2) errors.name = 'Please enter your name';
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = 'Enter a valid 10-digit mobile number';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) errors.email = 'Email looks incorrect';
  if (addressLine.length < 5) errors.addressLine = 'Please enter your house / street';
  if (area.length < 2) errors.area = 'Please enter your area';
  if (!/^6\d{5}$/.test(pincode)) errors.pincode = 'Enter a valid 6-digit pincode';
  return { data: { name, phone, email: email || null, addressLine, area, pincode, instructions, paymentMethod }, errors };
}

// Prices, availability and totals are always worked out here on the server,
// never trusted from the customer's phone.
export async function placeOrder(input, account = null) {
  const s = await getSettings();
  input = { ...input, customer: { ...(input.customer || {}) } };
  let useAddressId = null;
  if (account) {
    // Logged-in customers always order with their own account's mobile number.
    input.customer.phone = account.phone;
    if (!input.customer.name) input.customer.name = account.name;
    if (input.addressId) {
      const a = await one('select * from customer_addresses where id = $1 and customer_id = $2', [parseInt(input.addressId, 10) || 0, account.id]);
      if (!a) throw new OrderError('Please choose a delivery address');
      Object.assign(input.customer, { addressLine: a.address_line, area: a.area, pincode: a.pincode });
      useAddressId = a.id;
    }
  }
  const { data: c, errors } = validateCustomer(input.customer || {});
  if (Object.keys(errors).length) throw Object.assign(new OrderError('Please check your details'), { fields: errors });

  const wanted = new Map();
  for (const it of Array.isArray(input.items) ? input.items.slice(0, 50) : []) {
    const id = parseInt(it.variantId, 10);
    const qty = parseInt(it.quantity, 10);
    if (!Number.isInteger(id) || !Number.isInteger(qty) || qty < 1) continue;
    wanted.set(id, (wanted.get(id) || 0) + qty);
  }
  if (!wanted.size) throw new OrderError('Your cart is empty');
  for (const q of wanted.values()) if (q > s.maxQty) throw new OrderError(`Maximum ${s.maxQty} packets per item`);

  const ids = [...wanted.keys()];
  const rows = await query(
    `select v.id, v.weight_grams, v.price, v.is_available, p.id as product_id, p.name, p.is_active
     from variants v join products p on p.id = v.product_id where v.id = any($1::int[])`, [ids]);
  if (rows.length !== ids.length) throw new OrderError('Some items in your cart are no longer sold. Please refresh your cart.');
  const unavailable = rows.filter((r) => !r.is_available || !r.is_active);
  if (unavailable.length) throw new OrderError(`Sorry, ${unavailable.map((r) => r.name).join(', ')} is out of stock right now. Please remove it from your cart.`);

  const items = rows.map((r) => {
    const quantity = wanted.get(r.id);
    return { product_id: r.product_id, variant_id: r.id, product_name: r.name, weight_grams: r.weight_grams, unit_price: r.price, quantity, line_total: r.price * quantity };
  });
  const subtotal = items.reduce((a, i) => a + i.line_total, 0);
  const deliveryFee = deliveryFeeFor(subtotal, s);
  const total = subtotal + deliveryFee;
  const totalGrams = items.reduce((a, i) => a + i.weight_grams * i.quantity, 0);
  const totalPackets = items.reduce((a, i) => a + i.quantity, 0);

  // If the customer saw different prices (e.g. owner changed a price), stop and show the new total.
  if (input.expectedTotal != null && Number(input.expectedTotal) !== total) {
    throw Object.assign(new OrderError(`Prices have been updated. Your new total is ₹${total}. Please review your cart and place the order again.`), { priceChanged: true });
  }

  const token = crypto.randomBytes(18).toString('base64url');
  const order = await tx(async (db) => {
    // Guest orders never overwrite the details of a customer who has an account.
    const cust = await db.query(
      `insert into customers(phone, name, email, address) values ($1,$2,$3,$4)
       on conflict (phone) do update set
         name = case when customers.password_hash is null then excluded.name else customers.name end,
         email = case when customers.password_hash is null then coalesce(excluded.email, customers.email) else customers.email end,
         address = excluded.address, updated_at = now()
       returning id`, [c.phone, c.name, c.email, `${c.addressLine}, ${c.area} ${c.pincode}`]);
    if (account && !useAddressId && input.saveAddress) {
      const n = (await db.query('select count(*)::int as n from customer_addresses where customer_id = $1', [account.id])).rows[0].n;
      if (n < 10) {
        await db.query('insert into customer_addresses(customer_id, label, address_line, area, pincode, is_default) values ($1,$2,$3,$4,$5,$6)',
          [account.id, ['Home', 'Work', 'Other'].includes(input.addressLabel) ? input.addressLabel : 'Home', c.addressLine, c.area, c.pincode, n === 0]);
      }
    }
    const seq = await db.query(`select nextval('order_code_seq') as n`);
    const code = 'KS-' + seq.rows[0].n;
    const o = await db.query(
      `insert into orders(code, access_token, customer_id, customer_name, customer_phone, customer_email, address_line, area, pincode, instructions,
         payment_method, subtotal, delivery_fee, total, total_grams, total_packets)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) returning *`,
      [code, token, cust.rows[0].id, c.name, c.phone, c.email, c.addressLine, c.area, c.pincode, c.instructions,
        c.paymentMethod, subtotal, deliveryFee, total, totalGrams, totalPackets]);
    const ord = o.rows[0];
    for (const i of items) {
      await db.query(
        `insert into order_items(order_id, product_id, variant_id, product_name, weight_grams, unit_price, quantity, line_total)
         values ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [ord.id, i.product_id, i.variant_id, i.product_name, i.weight_grams, i.unit_price, i.quantity, i.line_total]);
    }
    await db.query(`insert into order_status_history(order_id, status, note, created_by) values ($1,'placed','', 'customer')`, [ord.id]);
    return ord;
  });

  await notifyNewOrder(order, items);
  return { order, items };
}

export async function getOrderItems(orderId) {
  return query('select * from order_items where order_id = $1 order by id', [orderId]);
}

export async function getOrderHistory(orderId) {
  return query('select status, note, created_at from order_status_history where order_id = $1 order by created_at, id', [orderId]);
}

// Customer access: needs the secret token that only their phone/link has.
export async function getOrderForCustomer(code, token) {
  if (!code || !token) return null;
  const o = await one('select * from orders where code = $1', [String(code).toUpperCase()]);
  if (!o) return null;
  const a = Buffer.from(o.access_token);
  const b = Buffer.from(String(token));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return o;
}

// Shown to customers: only their own order, no internal notes.
export function publicOrder(o, items, history) {
  return {
    code: o.code, token: o.access_token, status: customerStepKey(o.status), canCancel: customerCanCancel(o), createdAt: o.created_at,
    name: o.customer_name, paymentMethod: o.payment_method, paymentStatus: o.payment_status,
    subtotal: o.subtotal, deliveryFee: o.delivery_fee, total: o.total, totalGrams: o.total_grams, totalPackets: o.total_packets,
    trackingNumber: o.tracking_number, courier: o.courier,
    address: `${o.address_line}, ${o.area} ${o.pincode}`,
    items: items.map((i) => ({ name: i.product_name, grams: i.weight_grams, qty: i.quantity, unitPrice: i.unit_price, total: i.line_total })),
    history: history.map((h) => ({ status: customerStepKey(h.status), note: h.note, at: h.created_at }))
      .filter((h, i, a) => i === 0 || h.status !== a[i - 1].status || h.note),
  };
}

// Admin status change (also used by supplier workflow).
export async function setOrderStatus(orderId, status, { note = '', by = 'admin', notify = true, db = null } = {}) {
  if (!STATUS_KEYS.includes(status)) throw new OrderError('Unknown status');
  const run = async (c) => {
    const cur = await c.query('select * from orders where id = $1 for update', [orderId]);
    const o = cur.rows[0];
    if (!o) throw new OrderError('Order not found');
    if (o.status === status) return { order: o, changed: false };
    if (o.status === 'cancelled' || o.status === 'delivered') throw new OrderError(`Order ${o.code} is already ${o.status}`);
    if (status === 'cancelled' && !canCancel(o.status)) throw new OrderError('This order has already been shipped and cannot be cancelled');
    const upd = await c.query('update orders set status = $2, updated_at = now(), seen_by_admin = true where id = $1 returning *', [orderId, status]);
    await c.query('insert into order_status_history(order_id, status, note, created_by) values ($1,$2,$3,$4)', [orderId, status, clean(note, 300), by]);
    return { order: upd.rows[0], changed: true, prev: o.status };
  };
  const res = db ? await run(db) : await tx(run);
  if (res.changed && notify && !db) await notifyStatusChange(res.order, status, note, res.prev);
  return res;
}

// Customer cancels their own order (only before the shop has ordered stock from the supplier).
export async function cancelByCustomer(code, token, reason) {
  const o = await getOrderForCustomer(code, token);
  if (!o) throw new OrderError('Order not found');
  const res = await tx(async (db) => {
    const cur = (await db.query('select * from orders where id = $1 for update', [o.id])).rows[0];
    if (cur.status === 'cancelled') return { order: cur, changed: false };
    if (!customerCanCancel(cur)) throw new OrderError('This order is already being prepared, so it can no longer be cancelled here. Please message the shop on WhatsApp.');
    const upd = await db.query("update orders set status = 'cancelled', updated_at = now(), seen_by_admin = false where id = $1 returning *", [cur.id]);
    const note = 'Cancelled by customer' + (reason ? `: ${clean(reason, 150)}` : '');
    await db.query("insert into order_status_history(order_id, status, note, created_by) values ($1,'cancelled',$2,'customer')", [cur.id, note]);
    return { order: upd.rows[0], changed: true, note };
  });
  if (res.changed) await notifyCustomerCancelled(res.order, res.note);
  return res.order;
}
