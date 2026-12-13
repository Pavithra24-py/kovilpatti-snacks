import { getSettings } from '@/lib/settings';
import { PageHeader } from '../cart/CartClient';

export const metadata = { title: 'Privacy' };

export default async function Privacy() {
  const s = await getSettings();
  return (
    <div className="md:max-w-2xl md:mx-auto md:pt-6">
      <PageHeader title="Privacy" />
      <div className="p-5 flex flex-col gap-3 text-[15px] leading-relaxed text-[#4A3426]">
        <p><b>{s.shopName}</b> collects only what we need to deliver your order: your name, mobile number, delivery address, optional email, and the items you order.</p>
        <p>We use these details to prepare and deliver your order and to contact you about it (for example on WhatsApp). We do not sell your details or share them with anyone except as needed to deliver your order.</p>
        <p>Your cart and the list of orders placed from your phone are saved on your phone. You can clear them by clearing this site's data in your browser.</p>
        <p>To ask us to correct or delete your details, message us on WhatsApp at +{s.whatsapp}.</p>
      </div>
    </div>
  );
}
