import Link from 'next/link';
import { getOrderForCustomer, getOrderItems, getOrderHistory } from '@/lib/orders';
import { getSettings } from '@/lib/settings';
import { CUSTOMER_STEPS, customerStepIndex, customerStepKey, customerCanCancel } from '@/lib/status';
import { waLink, orderToShopText } from '@/lib/notify';
import { rupees, weight, dateTime } from '@/lib/format';
import { CheckIcon, ClockIcon, ChatIcon } from '@/components/icons';
import { PageHeader } from '../../cart/CartClient';
import Remember from './Remember';
import CancelOrder from './CancelOrder';

export const metadata = { title: 'Your order', robots: { index: false } };

export default async function TrackPage({ params, searchParams }) {
  const { code } = await params;
  const sp = await searchParams;
  const o = await getOrderForCustomer(code, sp.t);
  if (!o) {
    return (
      <div className="md:max-w-2xl md:mx-auto md:pt-6">
        <PageHeader title="Order" back="/orders" />
        <div className="p-6 text-center flex flex-col gap-3 items-center">
          <p className="font-bold text-lg">We couldn't open this order</p>
          <p className="text-brand-muted">The link may be incomplete. Find it with your order ID and mobile number.</p>
          <Link href="/orders" className="btn-primary h-12 px-6">Find my order</Link>
        </div>
      </div>
    );
  }
  const [items, history, s] = await Promise.all([getOrderItems(o.id), getOrderHistory(o.id), getSettings()]);
  const isNew = sp.new === '1';
  // Earliest time each customer step was reached (supplier steps count as "Preparing your order").
  const when = {};
  for (const h of history) { const k = customerStepKey(h.status); if (!when[k]) when[k] = h; }
  const cur = customerStepIndex(o.status);
  const cancelled = o.status === 'cancelled';
  const upiLink = s.upiId ? `upi://pay?pa=${encodeURIComponent(s.upiId)}&pn=${encodeURIComponent(s.upiName)}&am=${o.total}&cu=INR&tn=${encodeURIComponent('Order ' + o.code)}` : null;

  return (
    <div className="md:max-w-2xl md:mx-auto md:pt-6">
      <Remember code={o.code} token={o.access_token} />
      {isNew ? (
        <div className="bg-brand px-6 pt-10 pb-14 flex flex-col items-center gap-3 text-center rounded-b-[32px] md:rounded-[32px]">
          <div className="w-[72px] h-[72px] rounded-full bg-brand-gold flex items-center justify-center text-brand-dark"><CheckIcon width={38} height={38} /></div>
          <h1 className="text-[26px] font-extrabold text-brand-cream">Order received!</h1>
          <p className="text-[15px] text-[#F3D9A4] leading-relaxed">Thank you, {o.customer_name}. Your order ID is <b className="text-brand-cream">{o.code}</b>.</p>
        </div>
      ) : <PageHeader title={`Order ${o.code}`} back="/orders" />}

      <div className={`px-4 flex flex-col gap-3.5 pb-6 ${isNew ? '-mt-8' : 'pt-4'}`}>
        {isNew && (
          <div className="card p-4 flex flex-col gap-3 shadow-[0_6px_20px_rgba(90,40,20,0.10)]">
            <p className="text-sm text-[#4A3426] leading-relaxed">Tap below to send your order to the shop on WhatsApp, so the owner sees it straight away and can confirm with you.</p>
            <a href={waLink(s.whatsapp, orderToShopText(o, items))} target="_blank" rel="noopener noreferrer" className="btn h-12 bg-[#1F6B35] text-white gap-2"><ChatIcon width={20} height={20} />Send order on WhatsApp</a>
          </div>
        )}

        {o.payment_method === 'upi' && o.payment_status !== 'paid' && !cancelled && (
          <div className="card p-4 flex flex-col gap-2 border-2 border-brand-gold">
            <span className="font-bold">Pay {rupees(o.total)} by UPI</span>
            {s.upiId ? (<>
              <span className="text-sm">UPI ID: <b className="select-all">{s.upiId}</b></span>
              <span className="text-[13px] text-brand-muted">Add "{o.code}" in the payment note. We will mark it paid once we receive it.</span>
              <a href={upiLink} className="btn-primary h-11 mt-1">Open UPI app</a>
            </>) : <span className="text-sm text-brand-muted">The shop will share UPI payment details on WhatsApp.</span>}
          </div>
        )}
        {o.payment_method === 'upi' && o.payment_status === 'paid' && <div className="card px-4 py-3 text-sm font-semibold text-[#1F6B35]">UPI payment received. Thank you!</div>}

        <div className="card p-4 flex gap-3 items-center">
          <ClockIcon className="text-brand shrink-0" />
          <div className="flex flex-col">
            <span className="text-[15px] font-bold">{cancelled ? 'This order was cancelled' : o.status === 'delivered' ? 'Delivered' : `Usually delivered in ${s.processingText}`}</span>
            <span className="text-[13px] text-brand-muted">Placed {dateTime(o.created_at)}</span>
          </div>
        </div>

        <div className="card p-4 flex flex-col">
          <h2 className="text-base font-bold mb-3">Order status</h2>
          {cancelled ? (
            <div className="flex flex-col gap-1"><span className="font-bold text-brand">Cancelled</span>{when.cancelled?.note && <span className="text-sm text-brand-muted">{when.cancelled.note}</span>}<span className="text-xs text-brand-muted">{when.cancelled && dateTime(when.cancelled.created_at)}</span></div>
          ) : CUSTOMER_STEPS.map((st, i) => {
            const done = i < cur, now = i === cur;
            const h = when[st.key];
            return (
              <div key={st.key} className="flex gap-3 min-h-[50px]">
                <div className="flex flex-col items-center w-[22px]">
                  <div className={`w-[18px] h-[18px] rounded-full shrink-0 ${done ? 'bg-brand' : now ? 'bg-brand-gold ring-[5px] ring-brand-gold/30' : 'border-2 border-[#D9C6A3] bg-white'}`} />
                  {i < CUSTOMER_STEPS.length - 1 && <div className={`flex-1 w-0.5 ${done ? 'bg-brand' : 'bg-[#E6D6B8]'}`} />}
                </div>
                <div className="flex flex-col pb-3">
                  <span className={done || now ? 'text-[15px] font-bold' : 'text-sm text-[#8A6E58]'}>{st.label}</span>
                  {h && <span className="text-xs text-brand-muted">{dateTime(h.created_at)}{h.note ? ` · ${h.note}` : ''}</span>}
                  {st.key === 'shipped' && (done || now) && o.tracking_number && <span className="text-xs font-semibold">Tracking: {o.courier ? `${o.courier} ` : ''}{o.tracking_number}</span>}
                </div>
              </div>
            );
          })}
        </div>

        {!cancelled && (
          customerCanCancel(o)
            ? <CancelOrder code={o.code} token={o.access_token} />
            : o.status !== 'delivered' && <p className="text-[13px] text-brand-muted px-1">Want to cancel? Your order is already being prepared, so please <a href={waLink(s.whatsapp, `Hi, I would like to cancel my order ${o.code}.`)} target="_blank" rel="noopener noreferrer" className="text-brand font-semibold underline">message us on WhatsApp</a>.</p>
        )}

        <div className="card p-4 flex flex-col gap-2 text-sm">
          <h2 className="text-base font-bold">Items</h2>
          {items.map((i) => <div key={i.id} className="flex justify-between gap-3"><span>{i.product_name} · {weight(i.weight_grams)} × {i.quantity}</span><span>{rupees(i.line_total)}</span></div>)}
          <div className="flex justify-between text-brand-muted"><span>Delivery</span><span>{o.delivery_fee ? rupees(o.delivery_fee) : 'Free'}</span></div>
          <div className="flex justify-between font-extrabold text-base"><span>Total · {o.payment_method === 'upi' ? 'UPI' : 'Cash on delivery'}</span><span>{rupees(o.total)}</span></div>
          <div className="text-[13px] text-brand-muted pt-1">Deliver to: {o.address_line}, {o.area} {o.pincode}</div>
        </div>

        <a href={waLink(s.whatsapp, `Hi, I have a question about my order ${o.code}.`)} target="_blank" rel="noopener noreferrer" className="btn h-12 border-[1.5px] border-[#1F7A3E] text-[#1F6B35] gap-2 bg-white"><ChatIcon width={20} height={20} />Ask about this order on WhatsApp</a>
        <Link href="/" className="btn-outline h-12">Continue shopping</Link>
      </div>
    </div>
  );
}
