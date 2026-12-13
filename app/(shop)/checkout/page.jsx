import { getSettings } from '@/lib/settings';
import CheckoutClient from './CheckoutClient';
import { getCustomer, getAddresses } from '@/lib/customer';
export const metadata = { title: 'Checkout' };
export default async function CheckoutPage() {
  const [s, c] = await Promise.all([getSettings(), getCustomer().catch(() => null)]);
  const account = c ? { name: c.name, phone: c.phone, email: c.email, addresses: await getAddresses(c.id) } : null;
  return <CheckoutClient fee={s.deliveryFee} freeAbove={s.freeAbove} area={s.deliveryArea} upiEnabled={!!s.upiId} account={account} />;
}
