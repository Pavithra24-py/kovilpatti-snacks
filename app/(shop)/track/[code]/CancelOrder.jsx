'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const REASONS = ['Ordered by mistake', 'Want to change items', 'Delivery takes too long', 'Other'];

export default function CancelOrder({ code, token }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function cancel() {
    setBusy(true); setErr('');
    try {
      const r = await fetch('/api/orders/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, token, reason }) });
      const d = await r.json();
      if (!r.ok) { setErr(d.error || 'Could not cancel'); setBusy(false); return; }
      router.replace(`/track/${code}?t=${token}`);
      router.refresh();
    } catch {
      setErr('Network problem. Please try again.'); setBusy(false);
    }
  }

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="btn h-11 border-[1.5px] border-[#C9A9A9] text-brand bg-white">Cancel order</button>;
  }
  return (
    <div className="card p-4 flex flex-col gap-3 border-2 border-[#E9C5C5]">
      <span className="font-bold">Cancel order {code}?</span>
      <div className="flex flex-wrap gap-2">
        {REASONS.map((x) => (
          <button key={x} type="button" onClick={() => setReason(x)} aria-pressed={reason === x}
            className={`h-9 px-3 rounded-full text-sm ${reason === x ? 'bg-brand text-brand-cream' : 'bg-white border border-[#E0CBA6]'}`}>{x}</button>
        ))}
      </div>
      {err && <p role="alert" className="text-sm text-brand font-medium">{err}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setOpen(false)} disabled={busy} className="btn-outline h-11">Keep order</button>
        <button type="button" onClick={cancel} disabled={busy} className="btn h-11 bg-brand text-white">{busy ? 'Cancelling…' : 'Yes, cancel'}</button>
      </div>
    </div>
  );
}
