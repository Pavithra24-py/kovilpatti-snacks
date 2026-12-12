import { requireAdmin } from '@/lib/auth';
import { logout } from '../actions';
import { LogoMark } from '@/components/icons';
import AdminNav from '@/components/admin/AdminNav';
import NewOrderWatcher from '@/components/admin/NewOrderWatcher';

export const dynamic = 'force-dynamic';
export const metadata = { title: { default: 'Owner dashboard', template: '%s · Owner' }, robots: { index: false } };

export default async function PanelLayout({ children }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen bg-[#F7F1E6] lg:flex">
      <aside className="bg-brand-dark lg:w-60 lg:min-h-screen lg:shrink-0 flex lg:flex-col">
        <div className="flex items-center gap-2.5 px-4 py-3 lg:py-6 shrink-0">
          <LogoMark size={34} fg="#5C0F12" />
          <div className="hidden sm:flex flex-col leading-tight"><span className="text-[17px] font-extrabold text-brand-cream">Kovilpatti</span><span className="text-[11px] text-brand-gold tracking-[2px]">OWNER</span></div>
        </div>
        <AdminNav />
        <form action={logout} className="hidden lg:block mt-auto p-4">
          <p className="text-xs text-[#F3D9A4] mb-2">Signed in as {admin.name}</p>
          <button className="text-sm text-brand-cream underline">Sign out</button>
        </form>
      </aside>
      <main className="flex-1 min-w-0 p-4 sm:p-7 flex flex-col gap-5">
        <NewOrderWatcher />
        {children}
        <form action={logout} className="lg:hidden pt-4"><button className="text-sm text-brand underline">Sign out ({admin.name})</button></form>
      </main>
    </div>
  );
}
