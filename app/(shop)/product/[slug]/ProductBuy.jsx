'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCart } from '@/components/CartProvider';
import { rupees, weight } from '@/lib/format';

export default function ProductBuy({ product }) {
  const { add } = useCart();
  const router = useRouter();
  const first = product.variants.find((v) => v.available) || product.variants[0];
  const [vid, setVid] = useState(first?.id);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const v = product.variants.find((x) => x.id === vid);
  if (!v) return null;

  return (
    <>
      <div className="flex flex-col gap-2.5">
        <span className="text-sm font-bold">Choose pack size</span>
        <div className="flex gap-2.5 flex-wrap">
          {product.variants.map((x) => (
            <button key={x.id} type="button" disabled={!x.available} onClick={() => { setVid(x.id); setAdded(false); }} aria-pressed={x.id === vid}
              className={`w-[104px] h-16 rounded-2xl flex flex-col items-center justify-center gap-0.5 ${x.id === vid ? 'border-2 border-brand bg-[#FFF6F0]' : 'border-[1.5px] border-[#E0CBA6] bg-white'} disabled:opacity-50`}>
              <span className="text-[15px] font-bold">{weight(x.grams)}</span>
              <span className="text-[13px] font-semibold text-brand">{x.available ? rupees(x.price) : 'Sold out'}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="fixed bottom-[68px] inset-x-0 z-20 pb-[env(safe-area-inset-bottom)] md:static md:pb-0">
        <div className="mx-auto max-w-md md:max-w-none bg-white border-t border-brand-line md:border-0 md:rounded-2xl px-4 py-3 flex gap-3 items-center">
          <div className="flex items-center border-[1.5px] border-[#E0CBA6] rounded-2xl h-[52px]">
            <button type="button" aria-label="Decrease quantity" className="w-11 h-full text-2xl text-brand" onClick={() => { setQty(Math.max(1, qty - 1)); setAdded(false); }}>−</button>
            <span className="w-7 text-center text-[17px] font-bold" aria-live="polite">{qty}</span>
            <button type="button" aria-label="Increase quantity" className="w-11 h-full text-2xl text-brand" onClick={() => { setQty(Math.min(50, qty + 1)); setAdded(false); }}>+</button>
          </div>
          {added ? (
            <button type="button" className="btn-primary flex-1 h-[52px] text-base" onClick={() => router.push('/cart')}>Added ✓ · Go to cart</button>
          ) : (
            <button type="button" disabled={!v.available} className="btn-primary flex-1 h-[52px] text-base"
              onClick={() => { add(product, v, qty); setAdded(true); }}>
              {v.available ? `Add to cart · ${rupees(v.price * qty)}` : 'Out of stock'}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
