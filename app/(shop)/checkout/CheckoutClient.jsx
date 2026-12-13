'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import { PageHeader, deliveryFor } from '../cart/CartClient';
import { rememberOrder } from '@/lib/myorders';
import { rupees, weight } from '@/lib/format';

const SAVED = 'ks_details_v1';

function Field({ label, error, optional, children }) {
  return (
    <label className="label">
      <span>{label} {optional && <span className="font-normal text-brand-muted">(optional)</span>}</span>
      {children}
      {error && <span className="text-[13px] font-medium text-brand">{error}</span>}
    </label>
  );
}

export default function CheckoutClient({ fee, freeAbove, area, upiEnabled }) {
  const { items, ready, count, subtotal, grams, clear } = useCart();
  const router = useRouter();
  const [f, setF] = useState({ name: '', phone: '', email: '', addressLine: '', area: '', pincode: '', instructions: '', paymentMethod: 'cod' });
  const [errors, setErrors] = useState({});
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const delivery = deliveryFor(subtotal, fee, freeAbove);
  const total = subtotal + delivery;

  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(SAVED) || 'null'); if (s) setF((x) => ({ ...x, ...s, instructions: '', paymentMethod: 'cod' })); } catch {}
  }, []);
  useEffect(() => { if (ready && !items.length && !busy) router.replace('/cart'); }, [ready, items.length, busy, router]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); setMsg(''); setErrors({});
    try {
      const res = await fetch('/api/orders', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customer: f, items: items.filter((i) => !i.unavailable).map((i) => ({ variantId: i.variantId, quantity: i.qty })), expectedTotal: total }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.fields || {});
        setMsg(data.error || 'Could not place the order. Please try again.');
        setBusy(false);
        return;
      }
      const { name, phone, email, addressLine, area: a, pincode } = f;
      try { localStorage.setItem(SAVED, JSON.stringify({ name, phone, email, addressLine, area: a, pincode })); } catch {}
      rememberOrder(data.code, data.token);
      clear();
      router.replace(`/track/${data.code}?t=${data.token}&new=1`);
    } catch {
      setMsg('Network problem. Please check your internet and try again.');
      setBusy(false);
    }
  }

  return (
    <div className="pb-28 md:max-w-2xl md:mx-auto md:pt-6">
      <PageHeader title="Checkout" back="/cart" />
      <form id="checkout" onSubmit={submit} className="p-4 flex flex-col gap-3.5" noValidate>
        <section className="card p-4 flex flex-col gap-3">
          <h2 className="text-base font-bold">Your details</h2>
          <Field label="Full name" error={errors.name}><input className="input" autoComplete="name" value={f.name} onChange={set('name')} placeholder="e.g. Priya R" /></Field>
          <Field label="Mobile number (WhatsApp)" error={errors.phone}>
            <div className="flex gap-2"><span className="h-12 px-3 rounded-xl bg-[#F6EDDC] flex items-center font-medium">+91</span>
              <input className="input flex-1" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, '') })} placeholder="10-digit number" /></div>
          </Field>
          <Field label="Email" optional error={errors.email}><input className="input" type="email" autoComplete="email" value={f.email} onChange={set('email')} placeholder="for an order receipt" /></Field>
        </section>

        <section className="card p-4 flex flex-col gap-3">
          <h2 className="text-base font-bold">Delivery address · {area}</h2>
          <Field label="House / flat, street" error={errors.addressLine}><input className="input" autoComplete="address-line1" value={f.addressLine} onChange={set('addressLine')} placeholder="No. 12, Gandhi Street" /></Field>
          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Area" error={errors.area}><input className="input" value={f.area} onChange={set('area')} placeholder="Vandalur" /></Field>
            <Field label="Pincode" error={errors.pincode}><input className="input" inputMode="numeric" autoComplete="postal-code" maxLength={6} value={f.pincode} onChange={(e) => setF({ ...f, pincode: e.target.value.replace(/\D/g, '') })} placeholder="600048" /></Field>
          </div>
          <Field label="Instructions" optional><textarea rows={2} className="input h-auto py-2.5 resize-none" value={f.instructions} onChange={set('instructions')} maxLength={400} placeholder="Landmark, best time to deliver…" /></Field>
        </section>

        <section className="card p-4 flex flex-col gap-2.5">
          <h2 className="text-base font-bold">Payment</h2>
          {[['cod', 'Cash on delivery', 'Pay when your snacks arrive'], ...(upiEnabled ? [['upi', 'UPI (GPay, PhonePe, Paytm)', 'Our UPI ID is shown after you order. We confirm once we receive it.']] : [])].map(([k, t, d]) => (
            <label key={k} className={`flex items-center gap-3 rounded-xl px-3.5 py-3 ${f.paymentMethod === k ? 'border-2 border-brand bg-[#FFF6F0]' : 'border-[1.5px] border-[#E0CBA6]'}`}>
              <input type="radio" name="pay" value={k} checked={f.paymentMethod === k} onChange={() => setF({ ...f, paymentMethod: k })} className="w-5 h-5 accent-brand" />
              <span className="flex flex-col"><span className="text-[15px] font-bold">{t}</span><span className="text-[13px] text-brand-muted">{d}</span></span>
            </label>
          ))}
        </section>

        <section className="card p-4 flex flex-col gap-2 text-sm">
          <div className="flex justify-between items-center"><span className="text-[15px] font-bold">Order summary</span><Link href="/cart" className="text-brand font-semibold">Edit</Link></div>
          {items.filter((i) => !i.unavailable).map((i) => (
            <div key={i.variantId} className="flex justify-between gap-3"><span>{i.name} · {weight(i.grams)} × {i.qty}</span><span>{rupees(i.price * i.qty)}</span></div>
          ))}
          <div className="flex justify-between text-brand-muted"><span>Delivery</span><span>{delivery ? rupees(delivery) : 'Free'}</span></div>
          <div className="flex justify-between font-extrabold text-base pt-1"><span>Total · {count} packets · {weight(grams)}</span><span>{rupees(total)}</span></div>
        </section>
        {msg && <div role="alert" className="rounded-xl bg-[#F6E3E3] text-brand-dark px-4 py-3 text-sm font-medium">{msg}</div>}
      </form>

      <div className="fixed bottom-[68px] md:bottom-0 inset-x-0 z-20">
        <div className="mx-auto max-w-md md:max-w-2xl bg-white border-t border-brand-line px-4 py-3">
          <button type="submit" form="checkout" disabled={busy || !items.length} className="w-full h-[54px] rounded-2xl bg-brand text-brand-cream flex items-center justify-between px-5 disabled:opacity-60">
            <span className="text-[17px] font-extrabold">{rupees(total)}</span><span className="text-base font-bold">{busy ? 'Placing order…' : 'Place order'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
