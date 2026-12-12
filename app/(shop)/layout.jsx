import { CartProvider } from '@/components/CartProvider';
import BottomNav from '@/components/BottomNav';
import { getSettings } from '@/lib/settings';
import ServiceWorker from '@/components/ServiceWorker';

export const dynamic = 'force-dynamic';

export default async function ShopLayout({ children }) {
  let s;
  try {
    s = await getSettings();
  } catch (e) {
    // Before first-time setup (or if the database is unreachable) show a friendly page instead of a crash.
    console.error('Shop: settings failed', e);
    return (
      <div className="min-h-screen bg-brand-cream flex items-center justify-center p-6 text-center">
        <div className="max-w-sm flex flex-col gap-3">
          <h1 className="text-2xl font-extrabold text-brand">Kovilpatti Snacks</h1>
          <p className="text-brand-muted">The shop is getting ready. Please check back soon.</p>
          <a href="/setup" className="text-sm text-brand underline">Shop owner: open setup</a>
        </div>
      </div>
    );
  }
  return (
    <CartProvider>
      <div className="mx-auto max-w-md min-h-screen bg-brand-cream pb-24 relative">{children}</div>
      <BottomNav whatsapp={s.whatsapp} />
      <ServiceWorker />
    </CartProvider>
  );
}
