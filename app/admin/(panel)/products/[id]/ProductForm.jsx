'use client';
import { useState } from 'react';
import ActionForm, { Submit } from '@/components/admin/ActionForm';

let seq = 0;
const newKey = () => `n${Date.now().toString(36)}${seq++}`;

export default function ProductForm({ product, action }) {
  const p = product || { name: '', subtitle: '', description: '', ingredients: '', category: 'savouries', isActive: true, isFeatured: false, isBestseller: false, isNew: true, variants: [] };
  const [rows, setRows] = useState(() => (p.variants.length ? p.variants.map((v) => ({ key: `v${v.id}`, id: v.id, grams: v.grams, price: v.price, available: v.available })) : [{ key: newKey(), grams: 200, price: '', available: true }]));
  const [preview, setPreview] = useState(p.image || null);
  const update = (key, field, value) => setRows((r) => r.map((x) => (x.key === key ? { ...x, [field]: value } : x)));

  return (
    <ActionForm action={action} className="flex flex-col gap-4">
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="grid lg:grid-cols-[1fr_320px] gap-4 items-start">
        <section className="card p-5 flex flex-col gap-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="label">Product name<input name="name" defaultValue={p.name} className="input" required maxLength={80} /></label>
            <label className="label">Short line (shown under the name)<input name="subtitle" defaultValue={p.subtitle} className="input" maxLength={60} placeholder="e.g. Peanut candy" /></label>
          </div>
          <label className="label">Description<textarea name="description" defaultValue={p.description} rows={3} className="input h-auto py-2" maxLength={2000} /></label>
          <label className="label">Ingredients (copy from the packet; leave empty if unknown)<textarea name="ingredients" defaultValue={p.ingredients} rows={2} className="input h-auto py-2" maxLength={1000} /></label>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="label">Category<select name="category" defaultValue={p.category} className="input"><option value="sweets">Sweets</option><option value="savouries">Savouries</option></select></label>
            <label className="label">Display order (smaller shows first)<input name="sort_order" type="number" defaultValue={product?.sortOrder ?? 0} className="input" /></label>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <span className="text-sm font-bold">Pack sizes and prices</span>
            {rows.map((r) => (
              <div key={r.key} className="grid grid-cols-[1fr_1fr_auto_auto] gap-2 items-end">
                <input type="hidden" name="v_key" value={r.key} />
                {r.id && <input type="hidden" name={`v_id_${r.key}`} value={r.id} />}
                <label className="label">Weight (grams)<input name={`v_grams_${r.key}`} type="number" min="1" value={r.grams} onChange={(e) => update(r.key, 'grams', e.target.value)} className="input" required /></label>
                <label className="label">Price (₹)<input name={`v_price_${r.key}`} type="number" min="1" value={r.price} onChange={(e) => update(r.key, 'price', e.target.value)} className="input" required /></label>
                <label className="h-12 flex items-center gap-2 text-sm"><input type="checkbox" name="v_available" value={r.key} checked={r.available} onChange={(e) => update(r.key, 'available', e.target.checked)} className="w-5 h-5 accent-brand" />In stock</label>
                <button type="button" onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))} disabled={rows.length === 1} className="h-12 px-3 text-sm text-brand disabled:opacity-30" aria-label="Remove pack size">Remove</button>
              </div>
            ))}
            <button type="button" onClick={() => setRows((x) => [...x, { key: newKey(), grams: '', price: '', available: true }])} className="self-start text-sm font-semibold text-brand">+ Add pack size (e.g. 500 g)</button>
          </div>
        </section>

        <section className="card p-5 flex flex-col gap-3">
          <span className="text-sm font-bold">Photo</span>
          {preview ? <img src={preview} alt="" className="w-full aspect-square object-cover rounded-xl" /> : <div className="w-full aspect-square rounded-xl bg-[#F3E6CF] flex items-center justify-center text-sm text-brand-muted">No photo yet</div>}
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp" className="text-sm"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f)); }} />
          <span className="text-xs text-brand-muted">Square photos look best (JPG, max 3 MB).</span>
          <div className="flex flex-col gap-2 pt-2 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" name="is_active" defaultChecked={p.isActive} className="w-5 h-5 accent-brand" />Show in shop</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="is_bestseller" defaultChecked={p.isBestseller} className="w-5 h-5 accent-brand" />Best seller</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="is_featured" defaultChecked={p.isFeatured} className="w-5 h-5 accent-brand" />Featured (home banner)</label>
            <label className="flex items-center gap-2"><input type="checkbox" name="is_new" defaultChecked={p.isNew} className="w-5 h-5 accent-brand" />New arrival</label>
          </div>
        </section>
      </div>
      <div><Submit className="btn-primary h-12 px-8">{product ? 'Save changes' : 'Add product'}</Submit></div>
    </ActionForm>
  );
}
