import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query, one } from '@/lib/db';
import { SUPPLIER_STATUSES } from '@/lib/status';
import { weight, dateOnly } from '@/lib/format';
import StatusBadge from '@/components/admin/StatusBadge';
import ActionForm, { Submit } from '@/components/admin/ActionForm';
import { updateSupplierOrder } from '../../../actions';

export default async function SupplierOrderPage({ params }) {
  const { id: raw } = await params;
  const id = parseInt(raw, 10);
  const so = Number.isInteger(id) ? await one('select so.*, s.name as supplier_name, s.phone as supplier_phone from supplier_orders so left join suppliers s on s.id = so.supplier_id where so.id = $1', [id]) : null;
  if (!so) notFound();
  const lines = await query('select * from supplier_order_lines where supplier_order_id = $1 order by product_name, weight_grams', [id]);
  const orders = await query(
    `select o.id, o.code, o.customer_name, o.status,
       json_agg(json_build_object('variantId', i.variant_id, 'name', i.product_name, 'grams', i.weight_grams, 'qty', i.quantity)) as items
     from orders o join order_items i on i.order_id = o.id where o.supplier_order_id = $1 group by o.id order by o.id`, [id]);

  // Shortfall: which customer orders can't be completed if fewer packets arrived (first-come, first-served).
  const short = lines.filter((l) => l.packets_received != null && l.packets_received < l.packets_required);
  const affected = new Set();
  for (const l of short) {
    let left = l.packets_received;
    for (const o of orders) for (const i of o.items) {
      if (i.variantId === l.variant_id && i.grams === l.weight_grams) {
        if (left >= i.qty) left -= i.qty; else { affected.add(o.code); left = 0; }
      }
    }
  }
  const totalReq = lines.reduce((a, l) => a + l.packets_required, 0);

  return (
    <>
      <div className="flex flex-col">
        <Link href="/admin/supplier" className="text-sm text-brand font-semibold">← Supplier</Link>
        <h1 className="text-[28px] font-extrabold">Supplier order {so.code}</h1>
        <span className="text-sm text-brand-muted">{so.supplier_name} · placed {dateOnly(so.placed_at)}{so.supplier_phone ? ` · ${so.supplier_phone}` : ''}</span>
      </div>

      <ActionForm action={updateSupplierOrder} className="grid xl:grid-cols-[1fr_360px] gap-4 items-start">
        <input type="hidden" name="id" value={so.id} />
        <section className="card p-5 flex flex-col gap-3">
          <h2 className="text-lg font-bold">Packets</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-[15px] text-left">
              <thead><tr className="text-xs text-brand-muted"><th scope="col" className="py-2 font-semibold w-[38%]">PRODUCT</th><th scope="col" className="py-2 font-semibold w-[14%]">PACK</th><th scope="col" className="py-2 font-semibold text-right w-[16%]">ORDERED</th><th scope="col" className="py-2 font-semibold text-right w-[16%]">WEIGHT</th><th scope="col" className="py-2 pl-4 font-semibold">RECEIVED</th></tr></thead>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.id} className="border-t border-[#F0E4CF]">
                    <th scope="row" className="py-3 font-bold">{l.product_name}</th><td>{weight(l.weight_grams)}</td>
                    <td className="text-right text-lg font-extrabold">{l.packets_required}</td><td className="text-right">{weight(l.packets_required * l.weight_grams)}</td>
                    <td className="pl-4"><input name={`received_${l.id}`} type="number" min="0" defaultValue={l.packets_received ?? ''} placeholder="-" aria-label={`Received packets of ${l.product_name}`}
                      className={`input h-10 w-24 ${l.packets_received != null && l.packets_received < l.packets_required ? 'border-brand' : ''}`} /></td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr className="border-t-2 border-brand-ink"><th scope="row" className="py-3 font-extrabold">Total</th><td /><td className="text-right text-lg font-extrabold">{totalReq}</td><td /><td /></tr></tfoot>
            </table>
          </div>
          {short.length > 0 && (
            <div className="rounded-xl bg-[#F6E3E3] text-brand-dark px-4 py-3 text-sm">
              <b>Short delivery:</b> {short.map((l) => `${l.product_name} ${weight(l.weight_grams)} (${l.packets_received}/${l.packets_required})`).join(', ')}.
              {affected.size > 0 && <> Orders that can't be completed in full: <b>{[...affected].join(', ')}</b>. Contact these customers.</>}
            </div>
          )}
          <h3 className="font-bold pt-2">Customer orders in this batch</h3>
          <div className="flex flex-col divide-y divide-[#F0E4CF] text-sm">
            {orders.map((o) => (
              <Link key={o.id} href={`/admin/orders/${o.id}`} className="py-2 flex justify-between items-center gap-2 hover:bg-[#FFFAF2]">
                <span><b>{o.code}</b> · {o.customer_name}{affected.has(o.code) && <span className="ml-2 chip bg-[#F6E3E3] text-brand">short</span>}</span><StatusBadge status={o.status} />
              </Link>
            ))}
          </div>
        </section>

        <section className="card p-5 flex flex-col gap-3">
          <h2 className="text-lg font-bold">Status</h2>
          <label className="label">Supplier order status
            <select name="status" defaultValue={so.status} className="input">{SUPPLIER_STATUSES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
          </label>
          <label className="label">Expected delivery date<input type="date" name="expected_date" defaultValue={so.expected_date || ''} className="input" /></label>
          <label className="label">Supplier's confirmation / note<input name="supplier_note" defaultValue={so.supplier_note} className="input" /></label>
          <Submit className="btn-primary h-12">Save</Submit>
          <ul className="text-xs text-brand-muted list-disc pl-4 flex flex-col gap-1">
            <li>Supplier confirmed / shipped → customer orders move to "Supplier processing".</li>
            <li>Received → customer orders move to "Ready for dispatch".</li>
            <li>Cancelled → orders go back to the buying list.</li>
          </ul>
        </section>
      </ActionForm>
    </>
  );
}
