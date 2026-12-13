import Link from 'next/link';
import { getCustomer, getAddresses } from '@/lib/customer';
import { getSettings } from '@/lib/settings';
import ActionForm, { Submit } from '@/components/admin/ActionForm';
import { PageHeader } from '../cart/CartClient';
import AuthForms from './AuthForms';
import { saveAddress, deleteAddress, makeDefaultAddress, updateProfile, customerChangePassword, customerLogout } from './actions';

export const metadata = { title: 'My account', robots: { index: false } };

function AddressFields({ a }) {
  return (
    <>
      {a && <input type="hidden" name="id" value={a.id} />}
      <div className="flex gap-2">
        {['Home', 'Work', 'Other'].map((l) => (
          <label key={l} className="flex items-center gap-1.5 text-sm"><input type="radio" name="label" value={l} defaultChecked={(a?.label || 'Home') === l} className="accent-brand" />{l}</label>
        ))}
      </div>
      <label className="label">House / flat, street<input name="address_line" defaultValue={a?.address_line || ''} className="input" required /></label>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="label">Area<input name="area" defaultValue={a?.area || ''} className="input min-w-0" required /></label>
        <label className="label">Pincode<input name="pincode" defaultValue={a?.pincode || ''} className="input min-w-0" inputMode="numeric" maxLength={6} required /></label>
      </div>
      {!a?.is_default && <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_default" className="w-5 h-5 accent-brand" />Use as my default address</label>}
    </>
  );
}

export default async function AccountPage({ searchParams }) {
  const sp = await searchParams;
  const next = typeof sp.next === 'string' && sp.next.startsWith('/') && !sp.next.startsWith('//') ? sp.next : '/account';
  const [c, s] = await Promise.all([getCustomer(), getSettings()]);

  if (!c) {
    return (
      <div className="md:max-w-md md:mx-auto md:pt-6">
        <PageHeader title="My account" />
        <AuthForms next={next} whatsapp={s.whatsapp} />
      </div>
    );
  }

  const addresses = await getAddresses(c.id);
  return (
    <div className="md:max-w-2xl md:mx-auto md:pt-6">
      <PageHeader title="My account" />
      <div className="p-4 flex flex-col gap-4">
        <div className="card p-4 flex items-center justify-between gap-3">
          <div className="flex flex-col"><span className="text-lg font-bold">Hi, {c.name}</span><span className="text-sm text-brand-muted">+91 {c.phone}</span></div>
          <Link href="/orders" className="btn-primary h-11 px-4">My orders</Link>
        </div>

        <section className="card p-4 flex flex-col gap-3">
          <h2 className="text-base font-bold">Saved addresses</h2>
          {addresses.length === 0 && <p className="text-sm text-brand-muted">No saved address yet. Add one below, or it will be saved when you order.</p>}
          {addresses.map((a) => (
            <details key={a.id} className="rounded-xl border border-[#E0CBA6] p-3">
              <summary className="cursor-pointer list-none flex justify-between items-start gap-2">
                <span className="flex flex-col">
                  <span className="font-semibold">{a.label}{a.is_default && <span className="ml-2 chip bg-[#E6F2E8] text-[#1F6B35]">Default</span>}</span>
                  <span className="text-sm text-[#4A3426]">{a.address_line}, {a.area} {a.pincode}</span>
                </span>
                <span className="text-sm text-brand font-semibold shrink-0">Edit</span>
              </summary>
              <ActionForm action={saveAddress} className="flex flex-col gap-3 pt-3">
                <AddressFields a={a} />
                <div className="flex gap-2 flex-wrap"><Submit className="btn-primary h-11 px-5">Save</Submit></div>
              </ActionForm>
              <div className="flex gap-3 pt-2 text-sm">
                {!a.is_default && <form action={makeDefaultAddress}><input type="hidden" name="id" value={a.id} /><button className="text-brand underline">Make default</button></form>}
                <form action={deleteAddress}><input type="hidden" name="id" value={a.id} /><Submit className="text-brand underline" pending="Deleting…" confirm="Delete this address?">Delete</Submit></form>
              </div>
            </details>
          ))}
          <details className="rounded-xl border border-dashed border-[#C8952E] p-3">
            <summary className="cursor-pointer list-none text-brand font-semibold">+ Add a new address</summary>
            <ActionForm action={saveAddress} resetOnSuccess className="flex flex-col gap-3 pt-3">
              <AddressFields />
              <div><Submit className="btn-primary h-11 px-5">Add address</Submit></div>
            </ActionForm>
          </details>
        </section>

        <section className="card p-4 flex flex-col gap-3">
          <h2 className="text-base font-bold">My details</h2>
          <ActionForm action={updateProfile} className="flex flex-col gap-3">
            <label className="label">Name<input name="name" defaultValue={c.name} className="input" required /></label>
            <label className="label"><span>Email <span className="font-normal text-brand-muted">(optional)</span></span><input name="email" type="email" defaultValue={c.email || ''} className="input" /></label>
            <div><Submit className="btn-outline h-11 px-5">Save</Submit></div>
          </ActionForm>
        </section>

        <details className="card p-4">
          <summary className="cursor-pointer font-bold">Change password</summary>
          <ActionForm action={customerChangePassword} resetOnSuccess className="flex flex-col gap-3 pt-3">
            <label className="label">Current password<input name="current" type="password" className="input" autoComplete="current-password" required /></label>
            <label className="label">New password (6+ characters)<input name="next" type="password" className="input" autoComplete="new-password" minLength={6} required /></label>
            <div><Submit className="btn-outline h-11 px-5">Change password</Submit></div>
          </ActionForm>
        </details>

        <form action={customerLogout}><button className="btn-outline h-11 w-full">Log out</button></form>
      </div>
    </div>
  );
}
