'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['/admin', 'Dashboard'], ['/admin/orders', 'Orders'], ['/admin/supplier', 'Supplier'], ['/admin/products', 'Products'],
  ['/admin/customers', 'Customers'], ['/admin/reports', 'Reports'], ['/admin/settings', 'Settings'],
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="flex lg:flex-col gap-1 overflow-x-auto no-scrollbar px-2 lg:px-3 items-center lg:items-stretch">
      {LINKS.map(([href, label]) => {
        const active = href === '/admin' ? path === '/admin' : path.startsWith(href);
        return (
          <Link key={href} href={href}
            className={`shrink-0 h-11 rounded-xl px-3 flex items-center text-[15px] ${active ? 'bg-brand-gold/20 text-brand-cream font-semibold' : 'text-[#F3D9A4] hover:text-brand-cream'}`}>
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
