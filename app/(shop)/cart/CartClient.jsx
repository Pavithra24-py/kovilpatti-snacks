'use client';
import Link from 'next/link';
import { useCart } from '@/components/CartProvider';
import { BackIcon, TrashIcon } from '@/components/icons';
import { rupees, weight } from '@/lib/format';

export function deliveryFor(subtotal, fee, freeAbove) {
  if (subtotal <= 0) return 0;
  if (freeAbove > 0 && subtotal > freeAbove) return 0;
  return fee;
}

export function PageHeader({ title, back = '/', extra }) {
  return (
    <header className="sticky top-0 md:top-[72px] z-20 h-16 flex items-center gap-2.5 px-3 bg-white border-b border-brand-line md:rounded-2xl md:border">
      <Link href={back} aria-label="Back" className="w-11 h-11 flex items-center justify-center"><BackIcon /></Link>
      <h1 className="text-[19px] font-bold">{title}</h1>
      {extra && <span className="text-sm text-brand-muted">{extra}</span>}
    </header>
  );
}

export default function CartClient({ fee, freeAbove }) {
  const { items, ready, count, subtotal, grams, setQty, remove, changeVariant } = useCart();
  const delivery = deliveryFor(subtotal, fee, freeAbove);
  const total = subtotal + delivery;
  const hasUnavailable = items.some((i) => i.unavailable);

  if (ready && !items.length) {
    return (
      <div className="md:max-w-2xl md:mx-auto md:pt-6">
        <PageHeader title="Your cart" />
        <div className="px-6 py-16 flex flex-col items-center gap-4 text-center">
          <p className="text-lg font-bold">Your cart is empty</p>
          <p className="text-brand-muted">Add some Kovilpatti favourites to get started.</p>
          <Link href="/" className="btn-primary h-12 px-6">Browse snacks</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-28 md:max-w-2xl md:mx-auto md:pt-6">
      <PageHeader title="Your cart" extra={`${items.length} ${items.length === 1 ? 'item' : 'items'} · ${count} packets`} />
      <div className="p-4 flex flex-col gap-3.5">
        {freeAbove > 0 && subtotal > 0 && (
          <div className="card px-3.5 py-3 flex flex-col gap-2">
            {delivery > 0
              ? <span className="text-sm text-brand-dark">Add <b>{rupees(freeAbove + 1 - subtotal)}</b> more for <b>free delivery</b></span>
              : <span className="text-sm text-[#1F6B35] font-semibold">You get free delivery on this order</span>}
            <div className="h-2 rounded bg-[#F3E6CF]"><div className="h-2 rounded bg-brand-gold" style={{ width: `${Math.min(100, (subtotal / (freeAbove + 1)) * 100)}%` }} /></div>
          </div>
        )}

        {items.map((it) => (
          <div key={it.variantId} className={`card p-3 flex gap-3 items-center ${it.unavailable ? 'opacity-70' : ''}`}>
            <Link href={`/product/${it.slug}`} className="shrink-0">
              {it.image ? <img src={it.image} alt={it.name} className="w-[76px] h-[76px] rounded-xl object-cover" /> : <div className="w-[76px] h-[76px] rounded-xl bg-[#F3E6CF]" />}
            </Link>
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <div className="flex justify-between items-start gap-2">
                <span className="text-[15px] font-bold leading-tight">{it.name}</span>
                <button type="button" onClick={() => remove(it.variantId)} aria-label={`Remove ${it.name}`} className="w-8 h-8 -mt-1.5 -mr-1.5 flex items-center justify-center text-[#8A6E58]"><TrashIcon /></button>
              </div>
              {it.unavailable && <span className="text-xs font-semibold text-brand">Out of stock: please remove</span>}
              <div className="flex items-center justify-between gap-2">
                {it.variants && it.variants.length > 1 ? (
                  <select aria-label="Pack size" value={it.variantId} onChange={(e) => { const v = it.variants.find((x) => x.id === Number(e.target.value)); if (v) changeVariant(it.variantId, v); }}
                    className="h-8 rounded-lg border border-[#E0CBA6] bg-white px-1.5 text-[13px] font-semibold">
                    {it.variants.map((v) => <option key={v.id} value={v.id}>{weight(v.grams)} · {rupees(v.price)}</option>)}
                  </select>
                ) : <span className="h-8 px-2.5 rounded-lg border border-[#E0CBA6] text-[13px] font-semibold flex items-center">{weight(it.grams)}</span>}
                <div className="flex items-center bg-brand rounded-xl h-[34px] text-brand-cream">
                  <button type="button" aria-label="Decrease" className="w-8 h-full text-lg" onClick={() => setQty(it.variantId, it.qty - 1)}>−</button>
                  <span className="w-5 text-center font-bold text-[15px]">{it.qty}</span>
                  <button type="button" aria-label="Increase" className="w-8 h-full text-lg" onClick={() => setQty(it.variantId, it.qty + 1)}>+</button>
                </div>
                <span className="text-base font-extrabold w-14 text-right">{rupees(it.price * it.qty)}</span>
              </div>
              <span className="text-xs text-brand-muted">{rupees(it.price)} each</span>
            </div>
          </div>
        ))}

        <div className="card px-4 py-3.5 flex flex-col gap-2.5 text-sm">
          <span className="text-[15px] font-bold">Bill details</span>
          <div className="flex justify-between"><span className="text-brand-muted">Items ({count} {count === 1 ? "packet" : "packets"} · {weight(grams)})</span><span>{rupees(subtotal)}</span></div>
          <div className="flex justify-between"><span className="text-brand-muted">Delivery</span><span>{delivery ? rupees(delivery) : 'Free'}</span></div>
          <div className="h-px bg-[#F0E4CF]" />
          <div className="flex justify-between text-[17px] font-extrabold"><span>To pay</span><span>{rupees(total)}</span></div>
        </div>
      </div>

      <div className="fixed bottom-[68px] md:bottom-0 inset-x-0 z-20">
        <div className="mx-auto max-w-md md:max-w-2xl bg-white border-t border-brand-line px-4 py-3">
          {hasUnavailable
            ? <div className="h-[54px] rounded-2xl bg-[#F6E3E3] text-brand font-semibold flex items-center justify-center text-sm px-3 text-center">Remove out-of-stock items to continue</div>
            : <Link href="/checkout" className="h-[54px] rounded-2xl bg-brand text-brand-cream flex items-center justify-between px-5"><span className="text-[17px] font-extrabold">{rupees(total)}</span><span className="text-base font-bold">Proceed to checkout →</span></Link>}
        </div>
      </div>
    </div>
  );
}
