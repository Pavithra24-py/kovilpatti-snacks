import { headers } from 'next/headers';
import { cancelByCustomer, OrderError } from '@/lib/orders';
import { rateLimit, clientIp } from '@/lib/ratelimit';

export async function POST(req) {
  const ip = await clientIp(await headers());
  if (!(await rateLimit(`cancel:${ip}`, 10, 900))) return Response.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: 'Invalid request' }, { status: 400 }); }
  try {
    await cancelByCustomer(String(body.code || '').toUpperCase(), String(body.token || ''), String(body.reason || ''));
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 400 });
    console.error('cancel failed', e);
    return Response.json({ error: 'Something went wrong. Please message the shop on WhatsApp.' }, { status: 500 });
  }
}
