import Link from 'next/link';
import { notFound } from 'next/navigation';
import { query, one } from '@/lib/db';
import { getOrderItems, getOrderHistory } from '@/lib/orders';
import { ALL_STATUSES, statusLabel, canCancel } from '@/lib/status';
import { waLink, statusUpdateText, channelStatus } from '@/lib/notify';
import { rupees, weight, dateTime } from '@/lib/format';
import StatusBadge from '@/components/admin/StatusBadge';
import ActionForm, { Submit } from '@/components/admin/ActionForm';
import { changeStatus, saveOrderDetails, acceptOrder, rejectOrder, markSeen } from '../../../actions';
import MarkSeen from './MarkSeen';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const o = await one('select code from orders where id = $1', [parseInt(id, 10) || 0]);
  return { title: o ? o.code : 'Order' };
}

export default async function OrderDetail({ params }) {
  const { id: raw } = await params;
  const id = parseInt(raw, 10);
  const o = Number.isInteger(id) ? await one('select o.*, so.code as so_code from orders o left join supplier_orders so on so.id = o.supplier_order_id where o.id = $1', [id]) : null;
  if (!o) notFound();
  const [items, history, notes] = await Promise.all([
    getOrderItems(o.id), getOrderHistory(o.id),
    query('select channel, audience, recipient, status, error, created_at from notifications where order_id = $1 order by created_at desc limit 20', [o.id]),
  ]);
  const ch = channelStatus();
  const updateMsg = statusUpdateText(o, o.status, '');
  const finished = ['delivered', 'cancelled'].includes(o.status);

  return (
    <>
      {!o.seen_by_admin && <MarkSeen orderId={o.id} action={markSeen} />}
      <div className="flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-col">
          <Link href="/admin/orders" className="text-sm text-brand font-semibold">← All orders</Link>
          <h1 className="text-[28px] font-extrabold flex items-center gap-3">{o.code} <StatusBadge status={o.status} /></h1>
          <span className="text-sm text-brand-muted">Placed {dateTime(o.created_at)}{o.so_code ? ` · Supplier order ${o.so_code}` : ''}</span>
        </div>
        {o.status === 'placed' && (
          <div className="flex gap-2 flex-wrap">
            <form action={acceptOrder}><input type="hidden" name="orderId" value={o.id} /><button className="btn h-11 px-5 bg-[#1F6B35] text-white">Accept order</button></form>
            <form action={rejectOrder} className="flex gap-2">
              <input type="hidden" name="orderId" value={o.id} />
              <input name="reason" placeholder="Reason (shown to customer)" className="input h-11 w-56" />
              <button className="btn h-11 px-4 border border-[#C9A9A9] text-brand bg-white">Reject</button>
            </form>
          </div>
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-4 items-start">
        <div className="lg:col-span-2 flex flex-col gap-4">
          <section className="card p-5 flex flex-col gap-3">
            <h2 className="text-lg font-bold">Items</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-sm text-left">
                <thead><tr className="text-xs text-brand-muted"><th scope="col" className="py-2 font-semibold">PRODUCT</th><th scope="col" className="py-2 font-semibold">PACK</th><th scope="col" className="py-2 font-semibold text-right">PRICE</th><th scope="col" className="py-2 font-semibold text-right">PACKETS</th><th scope="col" className="py-2 font-semibold text-right">WEIGHT</th><th scope="col" className="py-2 font-semibold text-right">TOTAL</th></tr></thead>
                <tbody>
                  {items.map((i) => (
                    <tr key={i.id} className="border-t border-[#F0E4CF]"><th scope="row" className="py-2.5 font-semibold">{i.product_name}</th><td>{weight(i.weight_grams)}</td><td className="text-right">{rupees(i.unit_price)}</td><td className="text-right font-bold">{i.quantity}</td><td className="text-right">{weight(i.weight_grams * i.quantity)}</td><td className="text-right font-bold">{rupees(i.line_total)}</td></tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[#F0E4CF] text-brand-muted"><th scope="row" className="py-2 font-normal">Delivery</th><td /><td /><td /><td /><td className="text-right">{o.delivery_fee ? rupees(o.delivery_fee) : 'Free'}</td></tr>
                  <tr className="border-t-2 border-brand-ink font-extrabold"><th scope="row" className="py-2.5">Total</th><td /><td /><td className="text-right">{o.total_packets}</td><td className="text-right">{weight(o.total_grams)}</td><td className="text-right">{rupees(o.total)}</td></tr>
                </tfoot>
              </table>
            </div>
          </section>

          {!finished && (
            <section className="card p-5 flex flex-col gap-3">
              <h2 className="text-lg font-bold">Update status</h2>
              <ActionForm action={changeStatus} className="flex flex-col gap-3">
                <input type="hidden" name="orderId" value={o.id} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="label">New status
                    <select name="status" defaultValue="" className="input" required>
                      <option value="" disabled>Choose…</option>
                      {ALL_STATUSES.filter((s) => s.key !== o.status && (s.key !== 'cancelled' || canCancel(o.status))).map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
                    </select>
                  </label>
                  <label className="label">Note for customer (optional)<input name="note" className="input" placeholder="e.g. Arriving tomorrow evening" maxLength={300} /></label>
                </div>
                <div><Submit>Update status</Submit></div>
              </ActionForm>
              <div className="rounded-xl bg-[#FBF3E4] p-3 flex flex-col gap-2">
                <span className="text-sm font-semibold">Tell the customer on WhatsApp</span>
                <span className="text-xs text-brand-muted">After changing the status, tap this. It opens WhatsApp with the message ready: just press send.</span>
                <a href={waLink(o.customer_phone, updateMsg)} target="_blank" rel="noopener noreferrer" className="btn h-10 px-4 bg-[#1F6B35] text-white self-start text-sm">Send "{statusLabel(o.status)}" update on WhatsApp</a>
              </div>
            </section>
          )}

          <section className="card p-5 flex flex-col gap-3">
            <h2 className="text-lg font-bold">Payment, shipping and notes</h2>
            <ActionForm action={saveOrderDetails} className="flex flex-col gap-3">
              <input type="hidden" name="orderId" value={o.id} />
              <div className="grid sm:grid-cols-3 gap-3">
                <label className="label">Payment ({o.payment_method === 'upi' ? 'UPI' : 'Cash'})
                  <select name="payment_status" defaultValue={o.payment_status} className="input"><option value="pending">Not received yet</option><option value="paid">Received</option></select>
                </label>
                <label className="label">Courier (optional)<input name="courier" defaultValue={o.courier || ''} className="input" placeholder="e.g. DTDC" /></label>
                <label className="label">Tracking number (optional)<input name="tracking_number" defaultValue={o.tracking_number || ''} className="input" placeholder="Only if you have one" /></label>
              </div>
              <label className="label">Internal notes (customers never see these)<textarea name="internal_notes" defaultValue={o.internal_notes} rows={3} className="input h-auto py-2" /></label>
              <div><Submit>Save</Submit></div>
            </ActionForm>
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <section className="card p-5 flex flex-col gap-2 text-sm">
            <h2 className="text-lg font-bold">Customer</h2>
            <span className="font-semibold text-base">{o.customer_name}</span>
            <a href={`tel:+91${o.customer_phone}`} className="text-brand font-semibold">+91 {o.customer_phone}</a>
            {o.customer_email && <span>{o.customer_email}</span>}
            <span>{o.address_line}, {o.area} {o.pincode}</span>
            {o.instructions && <div className="rounded-lg bg-[#FFF6E3] px-3 py-2"><b>Instructions:</b> {o.instructions}</div>}
            <div className="flex gap-2 pt-1">
              <a href={waLink(o.customer_phone, `Hi ${o.customer_name}, this is Kovilpatti Snacks about your order ${o.code}.`)} target="_blank" rel="noopener noreferrer" className="btn h-10 px-3 bg-[#1F6B35] text-white text-sm">WhatsApp</a>
              <a href={`tel:+91${o.customer_phone}`} className="btn-outline h-10 px-3 text-sm">Call</a>
              <Link href={`/admin/orders?q=${o.customer_phone}`} className="btn-outline h-10 px-3 text-sm">Past orders</Link>
            </div>
          </section>

          <section className="card p-5 flex flex-col gap-2 text-sm">
            <h2 className="text-lg font-bold">History</h2>
            {history.map((h, i) => (
              <div key={i} className="flex flex-col border-l-2 border-brand-gold pl-3 py-1">
                <span className="font-semibold">{statusLabel(h.status)}</span>
                <span className="text-xs text-brand-muted">{dateTime(h.created_at)}{h.note ? ` · ${h.note}` : ''}</span>
              </div>
            ))}
          </section>

          <section className="card p-5 flex flex-col gap-2 text-sm">
            <h2 className="text-lg font-bold">Automatic notifications</h2>
            {!ch.email && !ch.whatsappApi && <p className="text-xs text-brand-muted">No automatic email or WhatsApp service is set up yet, so nothing is sent automatically. Use the WhatsApp buttons. (See Settings.)</p>}
            {notes.filter((n) => n.channel !== 'in_app').map((n, i) => (
              <div key={i} className="flex justify-between gap-2 text-xs">
                <span>{n.channel === 'email' ? 'Email' : 'WhatsApp API'} → {n.audience}</span>
                <span className={n.status === 'sent' ? 'text-[#1F6B35] font-semibold' : n.status === 'failed' ? 'text-brand font-semibold' : 'text-brand-muted'} title={n.error || ''}>
                  {n.status === 'not_configured' ? 'Not set up' : n.status}
                </span>
              </div>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
