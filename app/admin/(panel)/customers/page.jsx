import Link from 'next/link';
import { query } from '@/lib/db';
import { rupees, dateOnly } from '@/lib/format';

export const metadata = { title: 'Customers' };

export default async function CustomersPage({ searchParams }) {
  const sp = await searchParams;
  const q = String(sp.q || '').trim().slice(0, 60);
  const rows = await query(
    `select c.*, count(o.id)::int as orders, coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0)::int as spent, max(o.created_at) as last_order
     from customers c left join orders o on o.customer_id = c.id
     ${q ? 'where c.name ilike $1 or c.phone ilike $1' : ''}
     group by c.id order by last_order desc nulls last limit 300`, q ? [`%${q}%`] : []);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[28px] font-extrabold">Customers</h1><p className="text-sm text-brand-muted">{rows.length} customers</p></div>
        <div className="flex gap-2">
          <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Name or phone" className="input h-11 w-52" /><button className="btn-outline h-11 px-4">Search</button></form>
          <a href="/admin/export/customers" className="btn-outline h-11 px-4">Download CSV</a>
        </div>
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm text-left">
          <thead><tr className="text-xs text-brand-muted"><th scope="col" className="px-4 py-3 font-semibold w-[18%]">NAME</th><th scope="col" className="px-3 py-3 font-semibold w-[14%]">MOBILE</th><th scope="col" className="px-3 py-3 font-semibold">ADDRESS</th><th scope="col" className="px-3 py-3 font-semibold text-right w-[9%]">ORDERS</th><th scope="col" className="px-3 py-3 font-semibold text-right w-[11%]">TOTAL SPENT</th><th scope="col" className="px-3 py-3 font-semibold w-[12%]">LAST ORDER</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-brand-muted">No customers yet.</td></tr>}
            {rows.map((c) => (
              <tr key={c.id} className="border-t border-[#F0E4CF]">
                <th scope="row" className="px-4 py-3 font-semibold">{c.name}<div className="text-xs font-normal text-brand-muted">{c.email || ''}</div></th>
                <td className="px-3 py-3"><a href={`tel:+91${c.phone}`} className="text-brand">{c.phone}</a></td>
                <td className="px-3 py-3">{c.address}</td>
                <td className="px-3 py-3 text-right"><Link href={`/admin/orders?q=${c.phone}`} className="font-bold text-brand hover:underline">{c.orders}</Link></td>
                <td className="px-3 py-3 text-right font-bold">{rupees(c.spent)}</td>
                <td className="px-3 py-3">{c.last_order ? dateOnly(c.last_order) : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
