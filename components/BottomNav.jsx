'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from './CartProvider';
import { HomeIcon, ReceiptIcon, CartIcon, ChatIcon, UserIcon } from './icons';

export default function BottomNav({ whatsapp }) {
  const path = usePathname();
  const { count } = useCart();
  const cls = (active) => `flex flex-col items-center justify-center gap-1 text-[11px] font-semibold ${active ? 'text-brand' : 'text-brand-muted'}`;
  return (
    <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-brand-line pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto max-w-md h-[68px] grid grid-cols-5">
        <Link href="/" className={cls(path === '/')}><HomeIcon />Home</Link>
        <Link href="/orders" className={cls(path.startsWith('/orders') || path.startsWith('/track'))}><ReceiptIcon />My orders</Link>
        <Link href="/cart" className={`${cls(path === '/cart')} relative`}>
          <span className="relative"><CartIcon />
            {count > 0 && <span className="absolute -top-2 -right-3 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[11px] font-bold flex items-center justify-center">{count}</span>}
          </span>Cart
        </Link>
        <Link href="/account" className={cls(path.startsWith('/account'))}><UserIcon />Account</Link>
        <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className={`${cls(false)} !text-[#1F6B35]`}><ChatIcon />WhatsApp</a>
      </div>
    </nav>
  );
}
