import { query } from '@/lib/db';

// Current price/availability for the variants in a cart.
export async function GET(req) {
  const ids = (new URL(req.url).searchParams.get('variants') || '').split(',').map((x) => parseInt(x, 10)).filter(Number.isInteger).slice(0, 50);
  if (!ids.length) return Response.json({ variants: [] });
  const rows = await query(
    `select v.id, v.weight_grams as grams, v.price, (v.is_available and p.is_active) as available, p.name
     from variants v join products p on p.id = v.product_id where v.id = any($1::int[])`, [ids]);
  return Response.json({ variants: rows }, { headers: { 'Cache-Control': 'no-store' } });
}
