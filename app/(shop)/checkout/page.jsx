import { getSettings } from '@/lib/settings';
import CheckoutClient from './CheckoutClient';
export const metadata = { title: 'Checkout' };
export default async function CheckoutPage() {
  const s = await getSettings();
  return <CheckoutClient fee={s.deliveryFee} freeAbove={s.freeAbove} area={s.deliveryArea} upiEnabled={!!s.upiId} />;
}
