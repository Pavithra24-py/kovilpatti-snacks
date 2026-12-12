import crypto from 'node:crypto';
import { headers } from 'next/headers';
import { getOrderForCustomer, getOrderItems, getOrderHistory, publicOrder } from '@/lib/orders';
import { one } from '@/lib/db';
import { rateLimit, clientIp } from '@/lib/ratelimit';

// POST { orders: [{code, token}] }  -> the customer's own orders (from this phone)
// POST { code, phone }              -> find an order placed on another phone (needs the matching mobile number)
export async function POST(req) {
  const ip = await clientIp(await headers());
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }); }

  if (Array.isArray(body.orders)) {
    if (!(await rateLimit(`lookup:${ip}`, 60, 300))) return Response.json({ error: 'Please wait a moment and try again' }, { status: 429 });
    const out = [];
    for (const { code, token } of body.orders.slice(0, 30)) {
      const o = await getOrderForCustomer(code, token);
      if (o) out.push(publicOrder(o, await getOrderItems(o.id), await getOrderHistory(o.id)));
    }
    return Response.json({ orders: out });
  }

  if (!(await rateLimit(`find:${ip}`, 10, 900))) return Response.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  const code = String(body.code || '').trim().toUpperCase();
  const phone = String(body.phone || '').replace(/\D/g, '').slice(-10);
  const o = await one('select code, access_token, customer_phone from orders where code = $1', [code]);
  const ok = o && phone.length === 10 &&
    crypto.timingSafeEqual(Buffer.from(o.customer_phone.padEnd(10)), Buffer.from(phone.padEnd(10)));
  if (!ok) return Response.json({ error: 'No order found with that order ID and mobile number' }, { status: 404 });
  return Response.json({ code: o.code, token: o.access_token });
}
