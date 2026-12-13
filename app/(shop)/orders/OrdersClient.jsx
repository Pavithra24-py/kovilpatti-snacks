'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { PageHeader } from '../cart/CartClient';
import { loadMyOrders, rememberOrder } from '@/lib/myorders';
import { customerLabel } from '@/lib/status';
import { rupees, dateTime } from '@/lib/format';

const tone = (s) => s === 'delivered' ? 'bg-[#E6F2E8] text-[#1F6B35]' : s === 'cancelled' ? 'bg-[#F6E3E3] text-brand' : 'bg-[#FFF3D6] text-[#7A4A00]';

export default function OrdersClient({ accountOrders = [], loggedIn = false }) {
  const router = useRouter();
  const [orders, setOrders] = useState(null);
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const seen = new Set();
    const mine = [...accountOrders, ...loadMyOrders()].filter((o) => !seen.has(o.code) && seen.add(o.code));
    if (!mine.length) { setOrders([]); return; }
    fetch('/api/orders/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orders: mine }) })
      .then((r) => r.json()).then((d) => setOrders(d.orders || [])).catch(() => setOrders([]));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function find(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch('/api/orders/lookup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, phone }) });
    const d = await r.json();
    setBusy(false);
    if (!r.ok) { setErr(d.error || 'Not found'); return; }
    rememberOrder(d.code, d.token);
    router.push(`/track/${d.code}?t=${d.token}`);
  }

  const current = (orders || []).filter((o) => !['delivered', 'cancelled'].includes(o.status));
  const past = (orders || []).filter((o) => ['delivered', 'cancelled'].includes(o.status));
  const Card = ({ o }) => (
    <Link href={`/track/${o.code}?t=${o.token}`} className="card px-4 py-3.5 flex justify-between items-center gap-3">
      <div className="flex flex-col min-w-0">
        <span className="text-[15px] font-bold">{o.code} · {rupees(o.total)}</span>
        <span className="text-[13px] text-brand-muted truncate">{o.items.map((i) => i.name).join(', ')} · {o.totalPackets} packets</span>
        <span className="text-xs text-brand-muted">{dateTime(o.createdAt)}</span>
      </div>
      <span className={`chip shrink-0 ${tone(o.status)}`}>{customerLabel(o.status)}</span>
    </Link>
  );

  return (
    <div className="md:max-w-2xl md:mx-auto md:pt-6">
      <PageHeader title="My orders" />
      <div className="p-4 flex flex-col gap-4">
        {orders === null && <p className="text-brand-muted">Loading your orders…</p>}
        {orders && orders.length === 0 && (
          <div className="card p-5 text-center flex flex-col gap-2">
            <p className="font-bold">No orders on this phone yet</p>
            <p className="text-sm text-brand-muted">{loggedIn ? 'Orders you place will show up here.' : 'Orders you place on this phone show up here. Log in to see your orders on any phone.'}</p>
            <Link href="/" className="btn-primary h-11 mt-1">Start shopping</Link>
          </div>
        )}
        {current.length > 0 && <section className="flex flex-col gap-2"><h2 className="font-bold">Current</h2>{current.map((o) => <Card key={o.code} o={o} />)}</section>}
        {past.length > 0 && <section className="flex flex-col gap-2"><h2 className="font-bold">Past orders</h2>{past.map((o) => <Card key={o.code} o={o} />)}</section>}

        {!loggedIn && <Link href="/account?next=/orders" className="card px-4 py-3 text-sm font-semibold text-brand">Log in or create an account to see all your orders on any phone →</Link>}
        <form onSubmit={find} className="card p-4 flex flex-col gap-3">
          <h2 className="font-bold">Ordered from another phone?</h2>
          <label className="label">Order ID<input className="input uppercase" value={code} onChange={(e) => setCode(e.target.value)} placeholder="KS-1001" required /></label>
          <label className="label">Mobile number used for the order<input className="input" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} placeholder="10-digit number" required /></label>
          {err && <p role="alert" className="text-sm text-brand font-medium">{err}</p>}
          <button className="btn-primary h-12" disabled={busy}>{busy ? 'Searching…' : 'Find my order'}</button>
        </form>
      </div>
    </div>
  );
}
