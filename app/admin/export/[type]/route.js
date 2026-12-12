import { getAdmin } from '@/lib/auth';
import { periodReport, productReport, pendingOrders, supplierRequirements, allOrdersExport } from '@/lib/reports';
import { query } from '@/lib/db';
import { statusLabel } from '@/lib/status';

function csv(rows, cols) {
  const esc = (v) => {
    if (v == null) return '';
    let s = v instanceof Date ? v.toISOString().replace('T', ' ').slice(0, 16) : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formula injection
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + [cols.map((c) => c[0]).join(','), ...rows.map((r) => cols.map((c) => esc(typeof c[1] === 'function' ? c[1](r) : r[c[1]])).join(','))].join('\n');
}

export async function GET(req, { params }) {
  if (!(await getAdmin())) return new Response('Not signed in', { status: 401 });
  const { type } = await params;
  const days = Math.min(365, Math.max(1, parseInt(new URL(req.url).searchParams.get('days') || '30', 10) || 30));
  let body, name;
  if (['daily', 'weekly', 'monthly'].includes(type)) {
    body = csv(await periodReport(type), [['Period', 'label'], ['Orders', 'orders'], ['Cancelled', 'cancelled'], ['Packets sold', 'packets'], ['Sales (Rs)', 'sales']]);
    name = `${type}-sales`;
  } else if (type === 'products') {
    body = csv(await productReport(days), [['Product', 'product_name'], ['Pack (g)', 'weight_grams'], ['Packets', 'packets'], ['Total grams', 'grams'], ['Sales (Rs)', 'sales']]);
    name = `product-sales-${days}d`;
  } else if (type === 'pending') {
    body = csv(await pendingOrders(), [['Order', 'code'], ['Placed', 'created_at'], ['Customer', 'customer_name'], ['Phone', 'customer_phone'], ['Status', (r) => statusLabel(r.status)], ['Packets', 'total_packets'], ['Amount (Rs)', 'total']]);
    name = 'pending-orders';
  } else if (type === 'supplier') {
    body = csv(await supplierRequirements(), [['Product', 'product_name'], ['Pack (g)', 'weight_grams'], ['Packets', 'packets'], ['Total grams', 'grams'], ['From orders', 'orders']]);
    name = 'supplier-requirements';
  } else if (type === 'orders') {
    body = csv(await allOrdersExport(), [['Order', 'code'], ['Placed', 'created_at'], ['Status', (r) => statusLabel(r.status)], ['Customer', 'customer_name'], ['Phone', 'customer_phone'], ['Email', 'customer_email'],
      ['Address', 'address_line'], ['Area', 'area'], ['Pincode', 'pincode'], ['Items', 'items'], ['Packets', 'total_packets'], ['Grams', 'total_grams'],
      ['Subtotal', 'subtotal'], ['Delivery', 'delivery_fee'], ['Total', 'total'], ['Payment', 'payment_method'], ['Paid', 'payment_status'], ['Instructions', 'instructions']]);
    name = 'all-orders';
  } else if (type === 'customers') {
    const rows = await query(`select c.name, c.phone, c.email, c.address, count(o.id)::int as orders, coalesce(sum(o.total) filter (where o.status <> 'cancelled'),0)::int as spent
      from customers c left join orders o on o.customer_id = c.id group by c.id order by c.name`);
    body = csv(rows, [['Name', 'name'], ['Phone', 'phone'], ['Email', 'email'], ['Address', 'address'], ['Orders', 'orders'], ['Total spent (Rs)', 'spent']]);
    name = 'customers';
  } else return new Response('Unknown report', { status: 404 });
  const date = new Date().toISOString().slice(0, 10);
  return new Response(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="kovilpatti-${name}-${date}.csv"`, 'Cache-Control': 'no-store' } });
}
