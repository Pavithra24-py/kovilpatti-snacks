import Link from 'next/link';
import { query } from '@/lib/db';
import { supplierStatusLabel } from '@/lib/status';
import { dateOnly } from '@/lib/format';
import ActionForm, { Submit } from '@/components/admin/ActionForm';
import { createSupplierOrder, saveSupplier } from '../../actions';
import SupplierPlanner from './SupplierPlanner';

export const metadata = { title: 'Supplier' };

export default async function SupplierPage() {
  const orders = await query(
    `select o.id, o.code, o.customer_name, o.created_at,
       json_agg(json_build_object('variantId', i.variant_id, 'name', i.product_name, 'grams', i.weight_grams, 'qty', i.quantity) order by i.id) as items
     from orders o join order_items i on i.order_id = o.id
     where o.status = 'confirmed' and o.supplier_order_id is null
     group by o.id order by o.created_at`);
  const placedCount = await query(`select count(*)::int as n from orders where status = 'placed'`);
  const suppliers = await query('select * from suppliers order by id');
  const history = await query(
    `select so.*, s.name as supplier_name,
       (select coalesce(sum(packets_required),0)::int from supplier_order_lines where supplier_order_id = so.id) as packets,
       (select count(*)::int from orders where supplier_order_id = so.id) as order_count
     from supplier_orders so left join suppliers s on s.id = so.supplier_id order by so.placed_at desc limit 30`);

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-extrabold">Supplier buying list</h1>
        <p className="text-sm text-brand-muted">Adds up every accepted order that hasn't been sent to the supplier yet. Each product and pack size has its own line.</p>
        {placedCount[0].n > 0 && <p className="text-sm"><Link href="/admin/orders?status=placed" className="text-brand font-semibold underline">{placedCount[0].n} new orders</Link> are waiting to be accepted: they are not in this list until you accept them.</p>}
      </div>

      <SupplierPlanner orders={orders} suppliers={suppliers} action={createSupplierOrder} />

      <section className="card p-5 flex flex-col gap-3">
        <h2 className="text-lg font-bold">Supplier orders</h2>
        {history.length === 0 && <p className="text-sm text-brand-muted">No supplier orders yet.</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm text-left">
            {history.length > 0 && <thead><tr className="text-xs text-brand-muted"><th scope="col" className="py-2 font-semibold">ORDER</th><th scope="col" className="py-2 font-semibold">SUPPLIER</th><th scope="col" className="py-2 font-semibold">PLACED</th><th scope="col" className="py-2 font-semibold">EXPECTED</th><th scope="col" className="py-2 font-semibold text-right">PACKETS</th><th scope="col" className="py-2 font-semibold">STATUS</th></tr></thead>}
            <tbody>
              {history.map((s) => (
                <tr key={s.id} className="border-t border-[#F0E4CF]">
                  <th scope="row" className="py-2.5"><Link href={`/admin/supplier/${s.id}`} className="text-brand font-bold hover:underline">{s.code}</Link><div className="text-xs font-normal text-brand-muted">{s.order_count} customer orders</div></th>
                  <td>{s.supplier_name || '-'}</td><td>{dateOnly(s.placed_at)}</td><td>{s.expected_date ? dateOnly(s.expected_date) : '-'}</td>
                  <td className="text-right font-bold">{s.packets}</td><td>{supplierStatusLabel(s.status)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-5 flex flex-col gap-3">
        <h2 className="text-lg font-bold">Suppliers</h2>
        {suppliers.map((s) => (
          <ActionForm key={s.id} action={saveSupplier} className="grid sm:grid-cols-[1fr_160px_1fr_auto] gap-2 items-end">
            <input type="hidden" name="id" value={s.id} />
            <label className="label">Name<input name="name" defaultValue={s.name} className="input" /></label>
            <label className="label">Phone<input name="phone" defaultValue={s.phone || ''} className="input" /></label>
            <label className="label">Notes<input name="notes" defaultValue={s.notes || ''} className="input" /></label>
            <Submit className="btn-outline h-12 px-4">Save</Submit>
          </ActionForm>
        ))}
        <details><summary className="cursor-pointer text-sm font-semibold text-brand">+ Add another supplier</summary>
          <ActionForm action={saveSupplier} resetOnSuccess className="grid sm:grid-cols-[1fr_160px_1fr_auto] gap-2 items-end mt-3">
            <label className="label">Name<input name="name" className="input" required /></label>
            <label className="label">Phone<input name="phone" className="input" /></label>
            <label className="label">Notes<input name="notes" className="input" /></label>
            <Submit className="btn-primary h-12 px-4">Add</Submit>
          </ActionForm>
        </details>
      </section>
    </>
  );
}
