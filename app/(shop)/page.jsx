import { getActiveProducts } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { query } from '@/lib/db';
import HomeClient from './HomeClient';

export default async function Home() {
  const [products, s, offer] = await Promise.all([
    getActiveProducts(), getSettings(),
    query("select value from settings where key = 'offer_text'"),
  ]);
  return <HomeClient products={products} settings={s} offer={offer[0]?.value || ''} />;
}
