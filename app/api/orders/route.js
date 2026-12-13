import { headers } from 'next/headers';
import { placeOrder, OrderError } from '@/lib/orders';
import { rateLimit, clientIp } from '@/lib/ratelimit';
import { getCustomer } from '@/lib/customer';

export async function POST(req) {
  const ip = await clientIp(await headers());
  if (!(await rateLimit(`order:${ip}`, 8, 600))) {
    return Response.json({ error: 'Too many orders from this device. Please wait a few minutes or WhatsApp us.' }, { status: 429 });
  }
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }); }
  try {
    const account = await getCustomer().catch(() => null);
    const { order } = await placeOrder(body || {}, account);
    return Response.json({ code: order.code, token: order.access_token });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message, fields: e.fields, priceChanged: !!e.priceChanged }, { status: 400 });
    console.error('Order failed', e);
    return Response.json({ error: 'Something went wrong on our side. Your order was not placed. Please try again or WhatsApp us.' }, { status: 500 });
  }
}
