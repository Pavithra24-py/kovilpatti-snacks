'use client';
import { useMemo, useState } from 'react';
import ActionForm, { Submit } from '@/components/admin/ActionForm';
import { weight } from '@/lib/format';

export default function SupplierPlanner({ orders, suppliers, action }) {
  const [sel, setSel] = useState(() => new Set(orders.map((o) => o.id)));
  const [supplierId, setSupplierId] = useState(suppliers[0]?.id || '');
  const toggle = (id) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  // Group by product + pack size (variant). 200 g and 500 g of the same snack stay separate.
  const lines = useMemo(() => {
    const m = new Map();
    for (const o of orders) if (sel.has(o.id)) for (const i of o.items) {
      const key = `${i.variantId}|${i.name}|${i.grams}`;
      const l = m.get(key) || { name: i.name, grams: i.grams, packets: 0, from: [] };
      l.packets += i.qty; l.from.push(`${o.code} ×${i.qty}`);
      m.set(key, l);
    }
    return [...m.values()].sort((a, b) => a.name.localeCompare(b.name) || a.grams - b.grams);
  }, [orders, sel]);
  const totalPackets = lines.reduce((a, l) => a + l.packets, 0);
  const totalGrams = lines.reduce((a, l) => a + l.packets * l.grams, 0);

  const supplier = suppliers.find((s) => String(s.id) === String(supplierId));
  const msg = ['Hi, order from Kovilpatti Snacks (Chennai):', ...lines.map((l) => `• ${l.name} ${weight(l.grams)} × ${l.packets} packets`), `Total: ${totalPackets} packets (${weight(totalGrams)})`, 'Please confirm. Thank you!'].join('\n');
  const phone = (supplier?.phone || '').replace(/\D/g, '');
  const waHref = `https://wa.me/${phone.length === 10 ? '91' + phone : phone}?text=${encodeURIComponent(msg)}`;

  if (!orders.length) {
    return <section className="card p-5 text-sm text-brand-muted">Nothing to order right now. Accept new orders and they will be added up here.</section>;
  }

  return (
    <div className="grid xl:grid-cols-[1fr_380px] gap-4 items-start">
      <section className="card p-5 flex flex-col gap-3">
        <h2 className="text-lg font-bold">What to order</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-[15px] text-left">
            <thead><tr className="text-xs text-brand-muted"><th scope="col" className="py-2 font-semibold w-[30%]">PRODUCT</th><th scope="col" className="py-2 font-semibold w-[12%]">PACK</th><th scope="col" className="py-2 font-semibold text-right w-[12%]">PACKETS</th><th scope="col" className="py-2 font-semibold text-right w-[14%]">WEIGHT</th><th scope="col" className="py-2 pl-4 font-semibold">FROM ORDERS</th></tr></thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.name + l.grams} className="border-t border-[#F0E4CF]">
                  <th scope="row" className="py-3 font-bold">{l.name}</th><td>{weight(l.grams)}</td>
                  <td className="text-right text-lg font-extrabold">{l.packets}</td><td className="text-right">{weight(l.packets * l.grams)}</td>
                  <td className="pl-4 text-xs text-brand-muted">{l.from.join(' · ')}</td>
                </tr>
              ))}
            </tbody>
            <tfoot><tr className="border-t-2 border-brand-ink"><th scope="row" className="py-3 font-extrabold">Total</th><td /><td className="text-right text-lg font-extrabold">{totalPackets}</td><td className="text-right font-extrabold">{weight(totalGrams)}</td><td /></tr></tfoot>
          </table>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Orders included ({sel.size} of {orders.length})</span>
          <div className="flex flex-wrap gap-2">
            {orders.map((o) => (
              <label key={o.id} className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm cursor-pointer ${sel.has(o.id) ? 'border-brand bg-[#FFF6F0]' : 'border-[#E0CBA6] bg-white'}`}>
                <input type="checkbox" checked={sel.has(o.id)} onChange={() => toggle(o.id)} className="accent-brand" />{o.code} · {o.customer_name}
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="card p-5 flex flex-col gap-3">
        <h2 className="text-lg font-bold">Place with supplier</h2>
        <a href={waHref} target="_blank" rel="noopener noreferrer" className={`btn h-11 bg-[#1F6B35] text-white ${!lines.length ? 'pointer-events-none opacity-50' : ''}`}>1. Send list to supplier on WhatsApp</a>
        <ActionForm action={action} className="flex flex-col gap-3">
          {[...sel].map((id) => <input key={id} type="hidden" name="orderIds" value={id} />)}
          <label className="label">Supplier
            <select name="supplierId" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="input">
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          <label className="label">Expected delivery from supplier (optional)<input type="date" name="expected_date" className="input" /></label>
          <label className="label">Note (optional)<input name="supplier_note" className="input" placeholder="e.g. Confirmed by phone" /></label>
          <Submit className="btn-primary h-12" pending="Saving…">{`2. Mark as placed · update ${sel.size} orders`}</Submit>
          <p className="text-xs text-brand-muted">This records the supplier order and moves these customer orders to "Supplier order placed".</p>
        </ActionForm>
      </section>
    </div>
  );
}
