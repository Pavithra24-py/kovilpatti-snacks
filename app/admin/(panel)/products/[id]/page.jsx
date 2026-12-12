import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllProductsAdmin } from '@/lib/catalog';
import ProductForm from './ProductForm';
import { saveProduct, deleteProduct } from '../../../actions';
import { Submit } from '@/components/admin/ActionForm';

export default async function EditProduct({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === 'new';
  let product = null;
  if (!isNew) {
    product = (await getAllProductsAdmin()).find((p) => p.id === parseInt(id, 10));
    if (!product) notFound();
  }
  return (
    <>
      <div className="flex flex-col">
        <Link href="/admin/products" className="text-sm text-brand font-semibold">← Products</Link>
        <h1 className="text-[28px] font-extrabold">{isNew ? 'Add product' : product.name}</h1>
        {sp.saved && <p className="text-sm text-[#1F6B35] font-semibold">Product added. It is now live in the shop.</p>}
      </div>
      <ProductForm product={product} action={saveProduct} />
      {!isNew && (
        <form action={deleteProduct} className="card p-5 flex flex-wrap items-center justify-between gap-3">
          <input type="hidden" name="id" value={product.id} />
          <p className="text-sm text-brand-muted max-w-xl">Delete this product. If it was ever ordered, it is hidden instead so past orders stay correct. To pause it for a while, untick "Show in shop" above.</p>
          <Submit className="btn h-11 px-4 border border-[#C9A9A9] text-brand bg-white" pending="Deleting…" confirm={`Delete ${product.name}?`}>Delete product</Submit>
        </form>
      )}
    </>
  );
}
