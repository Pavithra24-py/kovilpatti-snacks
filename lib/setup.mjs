// Shared by `npm run db:setup` and the one-time /setup page.
import fs from 'node:fs';
import path from 'node:path';

const products = [
  { slug: 'kadalai-mittai', name: 'Kadalai Mittai', subtitle: 'Peanut candy', category: 'sweets', price: 60, img: 'kadalai-mittai.jpg', bestseller: true, featured: true,
    description: 'The classic Kovilpatti peanut candy: roasted peanuts set in jaggery, cut into bars.' },
  { slug: 'coco-mittai', name: 'Coco Mittai', subtitle: 'Nice candy', category: 'sweets', price: 65, img: 'coco-mittai.jpg',
    description: 'Soft, crumbly candy pieces from Kovilpatti, sold as "Nice Candy".' },
  { slug: 'muruku', name: 'Muruku', subtitle: 'Crispy spirals', category: 'savouries', price: 60, img: 'muruku.jpg', bestseller: true, featured: true,
    description: 'Crispy spiral murukku in the Kovilpatti style. A tea-time favourite.' },
  { slug: 'sevu', name: 'Sevu', subtitle: 'Crispy sev', category: 'savouries', price: 60, img: 'sevu.jpg',
    description: 'Crunchy golden sev sticks, Kovilpatti style.' },
  { slug: 'seeval', name: 'Seeval', subtitle: 'Crunchy flakes', category: 'savouries', price: 60, img: 'seeval.jpg',
    description: 'Thin, light and crunchy seeval flakes.' },
  { slug: 'special-sevu-seeval', name: 'Special Sevu & Seeval', subtitle: 'Ribbon mix', category: 'savouries', price: 60, img: 'special-sevu-seeval.jpg', isNew: true,
    description: 'A special ridged sevu and seeval mix with a spiced crunch.' },
  { slug: 'annamalaiyar-snacks', name: 'Annamalaiyar Snacks', subtitle: 'Pepper rings', category: 'savouries', price: 60, img: 'annamalaiyar.jpg', isNew: true,
    description: 'Curled ring snacks with pepper, from the Annamalaiyar range.' },
];

const settings = {
  shop_name: 'Kovilpatti Snacks',
  whatsapp_number: '917604809559',
  upi_id: '',
  upi_name: 'Kovilpatti Snacks',
  delivery_fee: '40',
  free_delivery_above: '499',
  processing_text: '2–4 days',
  delivery_area: 'Chennai',
  max_qty_per_item: '50',
};


export async function setupDatabase(client, root = process.cwd(), log = () => {}) {
  await client.query('create extension if not exists pgcrypto');
  await client.query(fs.readFileSync(path.join(root, 'scripts', 'schema.sql'), 'utf8'));
  log('Tables ready.');
  for (const [k, v] of Object.entries(settings)) {
    await client.query('insert into settings(key, value) values ($1,$2) on conflict (key) do nothing', [k, v]);
  }
  let { rows: sup } = await client.query("select id from suppliers where name = 'AMR Food Park, Kovilpatti'");
  if (!sup.length) {
    ({ rows: sup } = await client.query(
      "insert into suppliers(name, phone, notes) values ('AMR Food Park, Kovilpatti', '9842322549', '205 Kadalaikara Street, Kovilpatti 628501 (from packet label)') returning id"));
  }
  const supplierId = sup[0].id;
  let i = 0;
  for (const p of products) {
    i++;
    const exists = await client.query('select id from products where slug = $1', [p.slug]);
    if (exists.rows.length) continue;
    const file = path.join(root, 'seed-images', p.img);
    let imageId = null;
    if (fs.existsSync(file)) {
      const r = await client.query('insert into images(mime, data) values ($1,$2) returning id', ['image/jpeg', fs.readFileSync(file)]);
      imageId = r.rows[0].id;
    }
    const r = await client.query(
      `insert into products(slug, name, subtitle, description, category, image_id, supplier_id, is_bestseller, is_featured, is_new, sort_order)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id`,
      [p.slug, p.name, p.subtitle, p.description, p.category, imageId, supplierId, !!p.bestseller, !!p.featured, !!p.isNew, i]);
    await client.query('insert into variants(product_id, weight_grams, price) values ($1, 200, $2)', [r.rows[0].id, p.price]);
    log('Added product: ' + p.name);
  }
}
