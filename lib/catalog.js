import { query, one } from './db';

const imgUrl = (id) => (id ? `/api/images/${id}` : null);

function shape(rows) {
  const map = new Map();
  for (const r of rows) {
    if (!map.has(r.id)) {
      map.set(r.id, {
        id: r.id, slug: r.slug, name: r.name, subtitle: r.subtitle, description: r.description,
        ingredients: r.ingredients, category: r.category, image: imgUrl(r.image_id),
        isFeatured: r.is_featured, isBestseller: r.is_bestseller, isNew: r.is_new, isActive: r.is_active, sortOrder: r.sort_order,
        variants: [],
      });
    }
    if (r.variant_id) map.get(r.id).variants.push({ id: r.variant_id, grams: r.weight_grams, price: r.price, available: r.is_available });
  }
  const list = [...map.values()];
  for (const p of list) p.inStock = p.variants.some((v) => v.available);
  return list;
}

const BASE = `select p.*, v.id as variant_id, v.weight_grams, v.price, v.is_available
  from products p left join variants v on v.product_id = p.id`;

export async function getActiveProducts() {
  return shape(await query(`${BASE} where p.is_active order by p.sort_order, p.id, v.sort_order, v.weight_grams`));
}

export async function getProductBySlug(slug) {
  const list = shape(await query(`${BASE} where p.slug = $1 and p.is_active order by v.sort_order, v.weight_grams`, [slug]));
  return list[0] || null;
}

export async function getAllProductsAdmin() {
  return shape(await query(`${BASE} order by p.sort_order, p.id, v.sort_order, v.weight_grams`));
}
