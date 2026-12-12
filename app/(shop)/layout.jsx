import { CartProvider } from '@/components/CartProvider';
import BottomNav from '@/components/BottomNav';
import { getSettings } from '@/lib/settings';
import ServiceWorker from '@/components/ServiceWorker';

export const dynamic = 'force-dynamic';

export default async function ShopLayout({ children }) {
  const s = await getSettings();
  return (
    <CartProvider>
      <div className="mx-auto max-w-md min-h-screen bg-brand-cream pb-24 relative">{children}</div>
      <BottomNav whatsapp={s.whatsapp} />
      <ServiceWorker />
    </CartProvider>
  );
}
