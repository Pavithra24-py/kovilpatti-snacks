import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProductBySlug, getActiveProducts } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { BackIcon, CartIcon } from '@/components/icons';
import ProductCard from '@/components/ProductCard';
import ProductBuy from './ProductBuy';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  return { title: p ? p.name : 'Product' };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const [p, all, s] = await Promise.all([getProductBySlug(slug), getActiveProducts(), getSettings()]);
  if (!p) notFound();
  const related = all.filter((x) => x.id !== p.id && x.category === p.category).concat(all.filter((x) => x.id !== p.id && x.category !== p.category)).slice(0, 4);
  return (
    <div className="pb-24 md:pb-6 md:pt-8 md:grid md:grid-cols-2 md:gap-10 md:items-start">
      <div className="relative md:sticky md:top-24">
        {p.image ? <img src={p.image} alt={p.name} className="w-full aspect-square object-cover md:rounded-3xl" /> : <div className="w-full aspect-square bg-[#F3E6CF]" />}
        <Link href="/" aria-label="Back" className="absolute top-4 left-4 w-11 h-11 rounded-full bg-white/95 flex items-center justify-center"><BackIcon /></Link>
        <Link href="/cart" aria-label="Cart" className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/95 flex items-center justify-center"><CartIcon width={20} height={20} /></Link>
      </div>
      <div className="-mt-6 md:mt-0 relative bg-brand-cream rounded-t-3xl px-5 md:px-0 pt-5 md:pt-0 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            {p.inStock
              ? <span className="chip bg-[#E6F2E8] text-[#1F6B35]">In stock</span>
              : <span className="chip bg-[#F6E3E3] text-brand">Out of stock</span>}
            <span className="text-xs text-brand-muted">Sourced from Kovilpatti makers</span>
          </div>
          <h1 className="text-[28px] md:text-[40px] font-extrabold leading-tight">{p.name}</h1>
          {p.description && <p className="text-[15px] leading-relaxed text-[#4A3426] whitespace-pre-line">{p.description}</p>}
        </div>

        <ProductBuy product={p} />

        <div className="card px-4 py-1 text-sm">
          {p.ingredients && <div className="py-3 border-b border-[#F0E4CF] flex flex-col gap-1"><span className="text-brand-muted">Ingredients</span><span className="font-medium">{p.ingredients}</span></div>}
          <div className="py-3 flex justify-between gap-3"><span className="text-brand-muted">Delivery</span><span className="font-semibold text-right">{s.processingText} · {s.deliveryArea}</span></div>
        </div>

        {related.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="text-base font-bold">You may also like</h2>
            <div className="grid grid-cols-2 gap-3">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
          </section>
        )}
      </div>
    </div>
  );
}
