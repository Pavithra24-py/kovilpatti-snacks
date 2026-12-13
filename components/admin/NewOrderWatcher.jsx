'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// Checks for new orders every 20 seconds while the dashboard is open.
// Plays a short sound and shows a phone/browser notification if the owner allowed it.
export default function NewOrderWatcher() {
  const [count, setCount] = useState(0);
  const [push, setPush] = useState('checking'); // checking | unsupported | off | on | denied | busy
  const [pushMsg, setPushMsg] = useState('');
  const last = useRef(null);
  const router = useRouter();

  useEffect(() => {
    checkPush();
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

  function b64ToBytes(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
  }

  async function checkPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) { setPush('unsupported'); return; }
    if (Notification.permission === 'denied') { setPush('denied'); return; }
    try {
      const reg = await navigator.serviceWorker.register('/sw.js');
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        setPush('on');
        fetch('/api/admin/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub }) }).catch(() => {});
      } else setPush('off');
    } catch { setPush('unsupported'); }
  }

  async function enablePush() {
    setPush('busy'); setPushMsg('');
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { setPush(perm === 'denied' ? 'denied' : 'off'); return; }
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const { publicKey } = await fetch('/api/admin/push').then((r) => r.json());
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
      const r = await fetch('/api/admin/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub }) });
      if (!r.ok) throw new Error();
      setPush('on'); setPushMsg('Done! This device will get a notification for every new order.');
    } catch {
      setPush('off'); setPushMsg('Could not turn on alerts here. On iPhone, first add this page to the Home Screen and open it from there.');
    }
  }

  async function disablePush() {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg && await reg.pushManager.getSubscription();
      if (sub) {
        await fetch('/api/admin/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ unsubscribe: true, endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
    } catch {}
    setPush('off'); setPushMsg('');
  }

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
      {push === 'off' && (
        <button type="button" onClick={enablePush} className="rounded-xl bg-brand-gold text-brand-dark px-4 py-2.5 text-sm font-semibold">
          Get new-order alerts on this phone / laptop
        </button>
      )}
      {push === 'busy' && <span className="text-sm text-brand-muted">Turning on alerts…</span>}
      {push === 'on' && <span className="text-sm text-[#1F6B35] font-medium">New-order alerts are on for this device · <button type="button" onClick={disablePush} className="underline">turn off</button></span>}
      {push === 'denied' && <span className="text-sm text-brand-muted">Notifications are blocked for this site. Allow them in the browser's site settings to get new-order alerts.</span>}
      {pushMsg && <span className="text-sm text-brand-dark w-full">{pushMsg}</span>}
    </div>
  );
}
