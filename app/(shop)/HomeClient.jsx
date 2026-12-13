'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import { useCart } from '@/components/CartProvider';
import { LogoMark, CartIcon, PinIcon, SearchIcon, TruckIcon, ChatIcon, PhoneIcon } from '@/components/icons';
import { rupees } from '@/lib/format';

function Row({ title, items }) {
  if (!items.length) return null;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="px-[18px] text-xl font-bold">{title}</h2>
      <div className="flex gap-3 overflow-x-auto no-scrollbar px-[18px] pb-1 snap-x md:grid md:grid-cols-4 lg:grid-cols-5 md:overflow-visible">
        {items.map((p) => <div key={p.id} className="w-[160px] shrink-0 snap-start md:w-auto"><ProductCard p={p} /></div>)}
      </div>
    </section>
  );
}

export default function HomeClient({ products, settings, offer }) {
  const { count } = useCart();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const featured = products.find((p) => p.isFeatured && p.inStock) || products[0];
  const filtering = q.trim() !== '' || cat !== 'all';
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return products.filter((p) => (cat === 'all' || p.category === cat) && (!t || `${p.name} ${p.subtitle}`.toLowerCase().includes(t)));
  }, [products, q, cat]);
  const fv = featured?.variants.find((v) => v.available) || featured?.variants[0];

  return (
    <div>
      <header className="bg-brand px-[18px] pt-4 pb-5 md:px-8 md:py-8 md:mt-5 md:mx-[18px] flex flex-col gap-3.5 rounded-b-3xl md:rounded-3xl">
        <div className="flex items-center justify-between md:hidden">
          <div className="flex items-center gap-2.5">
            <LogoMark size={40} />
            <div className="flex flex-col leading-none">
              <span className="text-xl font-extrabold text-brand-cream">Kovilpatti</span>
              <span className="text-[10px] font-semibold text-brand-gold tracking-[4px] mt-0.5">SNACKS</span>
            </div>
          </div>
          <Link href="/cart" aria-label={`Cart, ${count} items`} className="relative w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center text-brand-cream">
            <CartIcon />
            {count > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-brand-gold text-brand-dark text-xs font-bold flex items-center justify-center">{count}</span>}
          </Link>
        </div>
        <div className="flex items-center gap-1.5 text-[13px] text-[#F3D9A4]"><PinIcon className="text-brand-gold" />Delivering across {settings.deliveryArea}</div>
        <label className="flex items-center gap-2.5 bg-white rounded-2xl px-3.5 h-12 text-brand-muted">
          <SearchIcon />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search murukku, mittai, sevu…" aria-label="Search products"
            className="flex-1 bg-transparent outline-none text-[15px] text-brand-ink" />
        </label>
      </header>

      <div className="py-[18px] flex flex-col gap-6">
        {!filtering && featured && (
          <div className="px-[18px] flex flex-col gap-3">
            <Link href={`/product/${featured.slug}`} className="flex items-center rounded-[22px] overflow-hidden h-[150px] md:h-[300px] bg-gradient-to-r from-brand-gold to-[#F3C861]">
              <div className="flex-1 pl-5 pr-2 md:pl-12 flex flex-col gap-2 md:gap-4">
                <span className="text-[11px] font-bold text-brand tracking-[2px]">FROM KOVILPATTI</span>
                <span className="text-xl md:text-5xl font-extrabold text-[#3D0A0C] leading-tight">{featured.name}, the real taste</span>
                {fv && <span className="self-start bg-brand text-brand-cream text-[13px] font-semibold px-3.5 py-1.5 rounded-full">Order now · {rupees(fv.price)}</span>}
              </div>
              {featured.image && <img src={featured.image} alt="" className="w-[150px] h-[150px] md:w-[300px] md:h-[300px] object-cover" />}
            </Link>
            {offer && <div className="rounded-2xl bg-brand-dark text-brand-cream px-4 py-3 text-sm font-semibold">{offer}</div>}
            {settings.freeAbove > 0 && (
              <div className="flex items-center gap-2.5 bg-white border border-dashed border-[#C8952E] rounded-2xl px-3.5 py-3 text-sm text-brand-dark">
                <TruckIcon className="text-brand" /><span><b>Free delivery</b> on orders above {rupees(settings.freeAbove)}</span>
              </div>
            )}
          </div>
        )}

        <div className="px-[18px] flex gap-2">
          {[['all', 'All'], ['sweets', 'Sweets'], ['savouries', 'Savouries']].map(([k, l]) => (
            <button key={k} onClick={() => setCat(k)} aria-pressed={cat === k}
              className={`h-10 px-[18px] rounded-full text-sm ${cat === k ? 'bg-brand text-brand-cream font-semibold' : 'bg-white border border-[#E0CBA6] font-medium'}`}>{l}</button>
          ))}
        </div>

        {filtering ? (
          <section className="px-[18px] flex flex-col gap-3">
            <h2 className="text-xl font-bold">{filtered.length} {filtered.length === 1 ? 'product' : 'products'}</h2>
            {filtered.length === 0 && <p className="text-brand-muted">Nothing matches "{q}". Try another name.</p>}
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">{filtered.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          </section>
        ) : (
          <>
            <Row title="Best sellers" items={products.filter((p) => p.isBestseller)} />
            <Row title="New arrivals" items={products.filter((p) => p.isNew)} />
            <section className="px-[18px] flex flex-col gap-3">
              <h2 className="text-xl font-bold">All snacks</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3 md:gap-4">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
            </section>
          </>
        )}

        <section className="mx-[18px] card p-4 flex flex-col gap-3 md:max-w-xl md:self-center md:w-full">
          <h2 className="text-base font-bold">Questions or bulk orders?</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <a href={`https://wa.me/${settings.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn h-12 bg-[#1F6B35] text-white gap-2"><ChatIcon width={20} height={20} />WhatsApp</a>
            <a href={`tel:+${settings.whatsapp}`} className="btn-outline h-12 gap-2"><PhoneIcon />Call</a>
          </div>
        </section>
        <p className="text-center text-xs text-brand-muted">{settings.shopName} · <Link href="/privacy" className="underline">Privacy</Link></p>
      </div>
    </div>
  );
}
