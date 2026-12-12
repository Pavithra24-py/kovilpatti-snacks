import Link from 'next/link';
import AddButton from './AddButton';
import { rupees, weight } from '@/lib/format';

export default function ProductCard({ p }) {
  const v = p.variants.find((x) => x.available) || p.variants[0];
  const tag = p.isBestseller ? 'BEST SELLER' : p.isNew ? 'NEW' : null;
  return (
    <Link href={`/product/${p.slug}`} className="card overflow-hidden flex flex-col shadow-[0_2px_10px_rgba(90,40,20,0.08)]">
      <div className="relative">
        {p.image
          ? <img src={p.image} alt={p.name} loading="lazy" className="w-full aspect-square object-cover" />
          : <div className="w-full aspect-square bg-[#F3E6CF]" />}
        {tag && <span className="absolute top-2 left-2 chip bg-brand text-brand-cream text-[10px] tracking-wide">{tag}</span>}
        {!p.inStock && <span className="absolute inset-0 bg-white/60 flex items-center justify-center font-bold text-brand-dark">Out of stock</span>}
      </div>
      <div className="p-3 flex flex-col gap-0.5 flex-1">
        <span className="text-[15px] font-bold leading-tight">{p.name}</span>
        <span className="text-xs text-brand-muted">{p.subtitle}{v ? ` · ${weight(v.grams)}` : ''}{p.variants.length > 1 ? ` +${p.variants.length - 1} sizes` : ''}</span>
        <div className="mt-auto pt-2 flex items-center justify-between">
          <span className="text-[17px] font-extrabold">{v ? rupees(v.price) : ''}</span>
          <AddButton product={p} variant={v} />
        </div>
      </div>
    </Link>
  );
}
