import Link from 'next/link';
import { query } from '@/lib/db';
import { rupees, dateTime, weight } from '@/lib/format';
import StatusBadge from '@/components/admin/StatusBadge';

export const metadata = { title: 'Orders' };

const FILTERS = [
  ['all', 'All', null], ['placed', 'New', ["placed"]], ['open', 'Pending', null],
  ['confirmed', 'Accepted', ['confirmed']], ['supplier', 'With supplier', ['supplier_ordered', 'supplier_processing']],
  ['shipping', 'Dispatch / delivery', ['ready', 'shipped', 'out_for_delivery']], ['delivered', 'Delivered', ['delivered']], ['cancelled', 'Cancelled', ['cancelled']],
];

export default async function OrdersPage({ searchParams }) {
  const sp = await searchParams;
  const f = FILTERS.find((x) => x[0] === sp.status) || FILTERS[0];
  const q = String(sp.q || '').trim().slice(0, 60);
  const where = [], params = [];
  if (f[0] === 'open') where.push(`status not in ('delivered','cancelled')`);
  else if (f[2]) { params.push(f[2]); where.push(`status = any($${params.length}::text[])`); }
  if (q) { params.push(`%${q}%`); where.push(`(code ilike $${params.length} or customer_name ilike $${params.length} or customer_phone ilike $${params.length})`); }
  const rows = await query(
    `select o.*, (select string_agg(product_name || ' ' || weight_grams || 'g ×' || quantity, ', ' order by id) from order_items where order_id = o.id) as items
     from orders o ${where.length ? 'where ' + where.join(' and ') : ''} order by created_at desc limit 200`, params);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[28px] font-extrabold">Orders</h1>
        <form className="flex gap-2"><input type="hidden" name="status" value={f[0]} /><input name="q" defaultValue={q} placeholder="Order ID, name or phone" className="input h-11 w-60" /><button className="btn-outline h-11 px-4">Search</button></form>
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {FILTERS.map(([k, l]) => (
          <Link key={k} href={`/admin/orders?status=${k}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            className={`shrink-0 h-9 px-3.5 rounded-full text-sm flex items-center ${f[0] === k ? 'bg-brand text-brand-cream font-semibold' : 'bg-white border border-[#E0CBA6]'}`}>{l}</Link>
        ))}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[820px] text-sm text-left">
          <thead><tr className="text-xs text-brand-muted">
            <th scope="col" className="px-4 py-3 font-semibold w-[12%]">ORDER</th><th scope="col" className="px-3 py-3 font-semibold w-[18%]">CUSTOMER</th>
            <th scope="col" className="px-3 py-3 font-semibold">ITEMS</th><th scope="col" className="px-3 py-3 font-semibold w-[10%]">AMOUNT</th>
            <th scope="col" className="px-3 py-3 font-semibold w-[10%]">PAYMENT</th><th scope="col" className="px-3 py-3 font-semibold w-[14%]">STATUS</th>
          </tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-brand-muted">No orders here yet.</td></tr>}
            {rows.map((o) => (
              <tr key={o.id} className="border-t border-[#F0E4CF] hover:bg-[#FFFAF2]">
                <th scope="row" className="px-4 py-3 align-top"><Link href={`/admin/orders/${o.id}`} className="font-bold text-brand underline-offset-2 hover:underline">{o.code}</Link>
                  {!o.seen_by_admin && o.status === 'placed' && <span className="ml-1.5 chip bg-brand text-white text-[10px]">NEW</span>}
                  <div className="text-xs font-normal text-brand-muted">{dateTime(o.created_at)}</div></th>
                <td className="px-3 py-3 align-top">{o.customer_name}<div className="text-xs text-brand-muted">{o.customer_phone} · {o.area}</div></td>
                <td className="px-3 py-3 align-top">{o.items}<div className="text-xs text-brand-muted">{o.total_packets} packets · {weight(o.total_grams)}</div></td>
                <td className="px-3 py-3 align-top font-bold">{rupees(o.total)}</td>
                <td className="px-3 py-3 align-top">{o.payment_method === 'upi' ? 'UPI' : 'Cash'}{o.payment_method === 'upi' && <div className={`text-xs ${o.payment_status === 'paid' ? 'text-[#1F6B35]' : 'text-[#9A5B12]'}`}>{o.payment_status === 'paid' ? 'Paid' : 'Check payment'}</div>}</td>
                <td className="px-3 py-3 align-top"><StatusBadge status={o.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
