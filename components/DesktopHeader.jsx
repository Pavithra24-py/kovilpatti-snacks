'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from './CartProvider';
import { LogoMark, CartIcon, ChatIcon, UserIcon } from './icons';

// Top menu for laptops/desktops. Phones use the bottom bar instead.
export default function DesktopHeader({ whatsapp }) {
  const path = usePathname();
  const { count } = useCart();
  const link = (href, active) => `px-3 h-10 rounded-xl flex items-center text-[15px] ${active ? 'bg-white/15 text-brand-cream font-semibold' : 'text-[#F3D9A4] hover:text-brand-cream'}`;
  return (
    <header className="hidden md:block sticky top-0 z-30 bg-brand shadow-sm">
      <div className="mx-auto max-w-6xl px-6 h-[72px] flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3">
          <LogoMark size={42} />
          <span className="flex flex-col leading-none">
            <span className="text-2xl font-extrabold text-brand-cream">Kovilpatti</span>
            <span className="text-[11px] font-semibold text-brand-gold tracking-[5px] mt-0.5">SNACKS</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          <Link href="/" className={link('/', path === '/')}>Shop</Link>
          <Link href="/orders" className={link('/orders', path.startsWith('/orders') || path.startsWith('/track'))}>My orders</Link>
          <Link href="/account" className={`${link('/account', path.startsWith('/account'))} gap-2`}><UserIcon width={18} height={18} />Account</Link>
          <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className={`${link('', false)} gap-2`}><ChatIcon width={18} height={18} />WhatsApp</a>
          <Link href="/cart" className="ml-2 h-11 px-4 rounded-xl bg-brand-gold text-brand-dark font-bold flex items-center gap-2">
            <CartIcon width={20} height={20} />Cart{count > 0 && <span className="min-w-6 h-6 px-1.5 rounded-full bg-brand text-brand-cream text-xs flex items-center justify-center">{count}</span>}
          </Link>
        </nav>
      </div>
    </header>
  );
}
