import { periodReport, productReport, pendingOrders, supplierRequirements } from '@/lib/reports';
import { rupees, weight, dateTime } from '@/lib/format';
import { statusLabel } from '@/lib/status';

export const metadata = { title: 'Reports' };

function Table({ head, rows, foot }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-sm text-left">
        <thead><tr className="text-xs text-brand-muted">{head.map((h, i) => <th key={h} scope="col" className={`py-2 font-semibold ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
        <tbody>{rows.length ? rows.map((r, i) => <tr key={i} className="border-t border-[#F0E4CF]">{r.map((c, j) => j ? <td key={j} className="py-2 text-right">{c}</td> : <th key={j} scope="row" className="py-2 font-semibold">{c}</th>)}</tr>) : <tr><td colSpan={head.length} className="py-4 text-brand-muted">No data yet.</td></tr>}</tbody>
        {foot && <tfoot><tr className="border-t-2 border-brand-ink font-extrabold">{foot.map((c, j) => j ? <td key={j} className="py-2 text-right">{c}</td> : <th key={j} scope="row" className="py-2">{c}</th>)}</tr></tfoot>}
      </table>
    </div>
  );
}

export default async function ReportsPage({ searchParams }) {
  const sp = await searchParams;
  const period = ['daily', 'weekly', 'monthly'].includes(sp.period) ? sp.period : 'daily';
  const days = [7, 30, 90, 365].includes(Number(sp.days)) ? Number(sp.days) : 30;
  const [rows, products, pending, req] = await Promise.all([periodReport(period), productReport(days), pendingOrders(), supplierRequirements()]);
  const sum = (arr, k) => arr.reduce((a, r) => a + r[k], 0);
  const Tab = ({ href, on, children }) => <a href={href} className={`h-9 px-3.5 rounded-full text-sm flex items-center ${on ? 'bg-brand text-brand-cream font-semibold' : 'bg-white border border-[#E0CBA6]'}`}>{children}</a>;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[28px] font-extrabold">Reports</h1>
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="self-center text-brand-muted">Download (Excel / CSV):</span>
          <a href="/admin/export/orders" className="btn-outline h-9 px-3">All orders</a>
          <a href={`/admin/export/${period}`} className="btn-outline h-9 px-3">{period[0].toUpperCase() + period.slice(1)} totals</a>
          <a href={`/admin/export/products?days=${days}`} className="btn-outline h-9 px-3">Product sales</a>
          <a href="/admin/export/pending" className="btn-outline h-9 px-3">Pending</a>
          <a href="/admin/export/supplier" className="btn-outline h-9 px-3">Supplier needs</a>
        </div>
      </div>

      <section className="card p-5 flex flex-col gap-3">
        <div className="flex flex-wrap gap-2 items-center justify-between"><h2 className="text-lg font-bold">Orders & sales</h2>
          <div className="flex gap-2"><Tab href="?period=daily" on={period === 'daily'}>Daily</Tab><Tab href="?period=weekly" on={period === 'weekly'}>Weekly</Tab><Tab href="?period=monthly" on={period === 'monthly'}>Monthly</Tab></div></div>
        <Table head={['Period', 'Orders', 'Cancelled', 'Packets sold', 'Sales']} rows={rows.map((r) => [r.label, r.orders, r.cancelled, r.packets, rupees(r.sales)])}
          foot={['Total', sum(rows, 'orders'), sum(rows, 'cancelled'), sum(rows, 'packets'), rupees(sum(rows, 'sales'))]} />
      </section>

      <section className="card p-5 flex flex-col gap-3">
        <div className="flex flex-wrap gap-2 items-center justify-between"><h2 className="text-lg font-bold">Product-wise sales</h2>
          <div className="flex gap-2">{[7, 30, 90, 365].map((d) => <Tab key={d} href={`?period=${period}&days=${d}`} on={days === d}>{d === 365 ? '1 year' : `${d} days`}</Tab>)}</div></div>
        <Table head={['Product', 'Pack', 'Packets', 'Quantity', 'Sales']} rows={products.map((p) => [p.product_name, weight(p.weight_grams), p.packets, weight(p.grams), rupees(p.sales)])}
          foot={['Total', '', sum(products, 'packets'), weight(sum(products, 'grams')), rupees(sum(products, 'sales'))]} />
      </section>

      <div className="grid xl:grid-cols-2 gap-4">
        <section className="card p-5 flex flex-col gap-3">
          <h2 className="text-lg font-bold">Pending orders ({pending.length})</h2>
          <Table head={['Order', 'Customer', 'Status', 'Amount']} rows={pending.map((o) => [`${o.code} · ${dateTime(o.created_at)}`, o.customer_name, statusLabel(o.status), rupees(o.total)])} />
        </section>
        <section className="card p-5 flex flex-col gap-3">
          <h2 className="text-lg font-bold">Supplier purchase requirements</h2>
          <Table head={['Product', 'Pack', 'Packets', 'Weight']} rows={req.map((r) => [r.product_name, weight(r.weight_grams), r.packets, weight(r.grams)])} />
        </section>
      </div>
    </>
  );
}
