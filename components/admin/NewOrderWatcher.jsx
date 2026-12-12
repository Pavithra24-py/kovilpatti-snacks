'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// Checks for new orders every 20 seconds while the dashboard is open.
// Plays a short sound and shows a phone/browser notification if the owner allowed it.
export default function NewOrderWatcher() {
  const [count, setCount] = useState(0);
  const [perm, setPerm] = useState('default');
  const last = useRef(null);
  const router = useRouter();

  useEffect(() => {
    if ('Notification' in window) setPerm(Notification.permission);
    let stop = false;
    async function tick() {
      try {
        const r = await fetch('/api/admin/new-orders', { cache: 'no-store' });
        if (!r.ok) return;
        const d = await r.json();
        if (stop) return;
        setCount(d.unseen);
        if (last.current !== null && d.latestId && d.latestId > last.current) {
          beep();
          if ('Notification' in window && Notification.permission === 'granted') new Notification('New order received', { body: d.latestCode, icon: '/icons/icon-192.png' });
          router.refresh();
        }
        last.current = d.latestId || 0;
        document.title = d.unseen ? `(${d.unseen}) New orders · Owner` : 'Owner dashboard';
      } catch {}
    }
    tick();
    const t = setInterval(tick, 20000);
    return () => { stop = true; clearInterval(t); };
  }, [router]);

  function beep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.25].forEach((d) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0.25, ctx.currentTime + d); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d + 0.2);
        o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.22);
      });
    } catch {}
  }

  return (
    <div className="flex flex-wrap gap-2 items-center empty:hidden">
      {count > 0 && <Link href="/admin/orders?status=placed" className="rounded-xl bg-brand text-brand-cream px-4 py-2.5 text-sm font-semibold">{count} new {count === 1 ? 'order' : 'orders'} waiting · open</Link>}
      {perm === 'default' && (
        <button type="button" onClick={() => Notification.requestPermission().then(setPerm)} className="rounded-xl border border-[#E0CBA6] bg-white px-3 py-2 text-sm">
          Turn on new-order alerts on this device
        </button>
      )}
    </div>
  );
}
