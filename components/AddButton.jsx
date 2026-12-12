'use client';
import { useCart } from './CartProvider';

// Compact ADD / − qty + control used on product cards.
export default function AddButton({ product, variant, size = 'sm' }) {
  const { add, setQty, qtyOf } = useCart();
  if (!variant || !variant.available) return <span className="text-xs font-semibold text-[#8A6E58]">Out of stock</span>;
  const q = qtyOf(variant.id);
  const h = size === 'sm' ? 'h-9' : 'h-12';
  if (!q) {
    return (
      <button type="button" onClick={(e) => { e.preventDefault(); add(product, variant, 1); }}
        className={`${h} px-4 rounded-xl border-[1.5px] border-brand text-brand bg-white text-[13px] font-bold active:scale-95`}
        aria-label={`Add ${product.name} to cart`}>ADD</button>
    );
  }
  return (
    <div className={`${h} flex items-center rounded-xl bg-brand text-brand-cream`} onClick={(e) => e.preventDefault()}>
      <button type="button" className={`w-9 ${h} text-lg`} aria-label="Decrease quantity" onClick={() => setQty(variant.id, q - 1)}>−</button>
      <span className="w-5 text-center font-bold text-[15px]" aria-live="polite">{q}</span>
      <button type="button" className={`w-9 ${h} text-lg`} aria-label="Increase quantity" onClick={() => setQty(variant.id, q + 1)}>+</button>
    </div>
  );
}
