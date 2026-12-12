import Link from 'next/link';
import { query, one } from '@/lib/db';
import { rupees, dateTime, maskPhone } from '@/lib/format';
import StatusBadge from '@/components/admin/StatusBadge';
import { acceptOrder } from '../actions';

export default async function Dashboard() {
  const c = await one(`select
    count(*)::int as total,
    count(*) filter (where status = 'placed')::int as new,
    count(*) filter (where status not in ('delivered','cancelled'))::int as pending,
    count(*) filter (where status = 'confirmed' and supplier_order_id is null)::int as to_order,
    count(*) filter (where status in ('supplier_ordered','supplier_processing'))::int as awaiting_supplier,
    count(*) filter (where status in ('ready','shipped','out_for_delivery'))::int as in_shipment,
    count(*) filter (where status = 'delivered')::int as completed,
    count(*) filter (where status = 'cancelled')::int as cancelled,
    coalesce(sum(total) filter (where status <> 'cancelled'), 0)::int as sales,
    coalesce(sum(total) filter (where status <> 'cancelled' and created_at >= date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'), 0)::int as sales_today
    from orders`);
  const popular = await query(`select i.product_name, sum(i.quantity)::int as packets, sum(i.weight_grams * i.quantity)::int as grams
    from order_items i join orders o on o.id = i.order_id where o.status <> 'cancelled' and o.created_at > now() - interval '30 days'
    group by i.product_name order by packets desc limit 5`);
  const newest = await query(`select id, code, customer_name, customer_phone, total, total_packets, status, created_at from orders where status = 'placed' order by created_at desc limit 8`);

  const tiles = [
    ['Total orders', c.total, '/admin/orders'], ['New orders', c.new, '/admin/orders?status=placed'], ['Pending', c.pending, '/admin/orders?status=open'],
    ['To order from supplier', c.to_order, '/admin/supplier'], ['Awaiting supplier', c.awaiting_supplier, '/admin/orders?status=supplier'],
    ['In shipment', c.in_shipment, '/admin/orders?status=shipping'], ['Completed', c.completed, '/admin/orders?status=delivered'], ['Cancelled', c.cancelled, '/admin/orders?status=cancelled'],
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[28px] font-extrabold">Dashboard</h1><p className="text-sm text-brand-muted">Today's sales {rupees(c.sales_today)}</p></div>
        <Link href="/admin/supplier" className="btn-primary h-11 px-5">Supplier buying list →</Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
        {tiles.map(([l, v, href]) => (
          <Link key={l} href={href} className="card p-4 flex flex-col gap-1 hover:ring-2 hover:ring-brand-gold">
            <span className="text-[13px] text-brand-muted">{l}</span><span className="text-3xl font-extrabold">{v}</span>
          </Link>
        ))}
        <div className="card p-4 flex flex-col gap-1 bg-brand"><span className="text-[13px] text-[#F3D9A4]">Total sales</span><span className="text-3xl font-extrabold text-brand-cream">{rupees(c.sales)}</span></div>
      </div>

      <section className="card p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex justify-between items-center"><h2 className="text-lg font-bold">New orders</h2><Link href="/admin/orders" className="text-sm font-semibold text-brand">All orders</Link></div>
        {newest.length === 0 && <p className="text-brand-muted text-sm">No new orders right now. New orders appear here automatically.</p>}
        <div className="flex flex-col divide-y divide-[#F0E4CF]">
          {newest.map((o) => (
            <div key={o.id} className="py-3 flex flex-wrap items-center gap-3 justify-between">
              <Link href={`/admin/orders/${o.id}`} className="flex flex-col min-w-[200px]">
                <span className="font-bold">{o.code} · {o.customer_name}</span>
                <span className="text-xs text-brand-muted">{dateTime(o.created_at)} · {maskPhone(o.customer_phone)} · {o.total_packets} packets</span>
              </Link>
              <div className="flex items-center gap-2">
                <span className="font-bold mr-2">{rupees(o.total)}</span>
                <form action={acceptOrder}><input type="hidden" name="orderId" value={o.id} /><button className="btn h-9 px-3 bg-[#1F6B35] text-white text-sm">Accept</button></form>
                <Link href={`/admin/orders/${o.id}`} className="btn-outline h-9 px-3 text-sm">Open</Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-4 sm:p-5 flex flex-col gap-2">
        <h2 className="text-lg font-bold">Most popular · last 30 days</h2>
        {popular.length === 0 && <p className="text-sm text-brand-muted">No sales yet.</p>}
        {popular.map((p, i) => <div key={p.product_name} className="flex justify-between text-sm"><span>{i + 1}. {p.product_name}</span><span className="font-bold">{p.packets} packets</span></div>)}
      </section>
    </>
  );
}
