import OrdersClient from './OrdersClient';
import { getCustomer } from '@/lib/customer';
import { query } from '@/lib/db';

export const metadata = { title: 'My orders' };

export default async function OrdersPage() {
  const c = await getCustomer().catch(() => null);
  const accountOrders = c
    ? await query('select code, access_token as token from orders where customer_id = $1 or customer_phone = $2 order by created_at desc limit 50', [c.id, c.phone])
    : [];
  return <OrdersClient accountOrders={accountOrders} loggedIn={!!c} />;
}
