import { getSettings } from '@/lib/settings';
import CartClient from './CartClient';
export const metadata = { title: 'Cart' };
export default async function CartPage() {
  const s = await getSettings();
  return <CartClient fee={s.deliveryFee} freeAbove={s.freeAbove} />;
}
