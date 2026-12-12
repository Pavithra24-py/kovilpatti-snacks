import Link from 'next/link';
import { getAllProductsAdmin } from '@/lib/catalog';
import { rupees, weight } from '@/lib/format';

export const metadata = { title: 'Products' };

export default async function ProductsPage() {
  const products = await getAllProductsAdmin();
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[28px] font-extrabold">Products</h1><p className="text-sm text-brand-muted">Changes show in the shop straight away. No code changes needed.</p></div>
        <Link href="/admin/products/new" className="btn-primary h-11 px-5">+ Add product</Link>
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
        {products.map((p) => (
          <Link key={p.id} href={`/admin/products/${p.id}`} className={`card p-3 flex gap-3 items-center hover:ring-2 hover:ring-brand-gold ${p.isActive ? '' : 'opacity-60'}`}>
            {p.image ? <img src={p.image} alt="" className="w-20 h-20 rounded-xl object-cover" /> : <div className="w-20 h-20 rounded-xl bg-[#F3E6CF]" />}
            <div className="flex flex-col gap-1 min-w-0">
              <span className="font-bold">{p.name}</span>
              <span className="text-xs text-brand-muted">{p.variants.map((v) => `${weight(v.grams)} ${rupees(v.price)}${v.available ? '' : ' (out)'}`).join(' · ')}</span>
              <div className="flex gap-1 flex-wrap">
                {!p.isActive && <span className="chip bg-gray-200 text-gray-700">Hidden</span>}
                {p.isActive && !p.inStock && <span className="chip bg-[#F6E3E3] text-brand">Out of stock</span>}
                {p.isBestseller && <span className="chip bg-[#FFE7C2] text-[#7A4A00]">Best seller</span>}
                {p.isFeatured && <span className="chip bg-[#E3ECFA] text-[#1F3F7A]">Featured</span>}
                {p.isNew && <span className="chip bg-[#E6F2E8] text-[#1F6B35]">New</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
