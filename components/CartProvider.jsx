'use client';
import { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';

const CartCtx = createContext(null);
const KEY = 'ks_cart_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { setItems([]); }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  }, [items, ready]);

  // Refresh prices/availability from the server so the cart never shows stale prices.
  useEffect(() => {
    if (!ready || !items.length) return;
    const ids = items.map((i) => i.variantId).join(',');
    fetch(`/api/catalog?variants=${ids}`).then((r) => r.json()).then((data) => {
      const map = new Map(data.variants.map((v) => [v.id, v]));
      setItems((cur) => cur.map((i) => {
        const v = map.get(i.variantId);
        if (!v) return { ...i, unavailable: true };
        return { ...i, price: v.price, grams: v.grams, name: v.name, unavailable: !v.available };
      }));
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const add = useCallback((product, variant, qty = 1) => {
    setItems((cur) => {
      const found = cur.find((i) => i.variantId === variant.id);
      if (found) return cur.map((i) => (i.variantId === variant.id ? { ...i, qty: Math.min(50, i.qty + qty) } : i));
      return [...cur, { variantId: variant.id, productId: product.id, slug: product.slug, name: product.name, image: product.image, grams: variant.grams, price: variant.price, qty, variants: product.variants }];
    });
  }, []);
  const setQty = useCallback((variantId, qty) => {
    setItems((cur) => (qty <= 0 ? cur.filter((i) => i.variantId !== variantId) : cur.map((i) => (i.variantId === variantId ? { ...i, qty: Math.min(50, qty) } : i))));
  }, []);
  const remove = useCallback((variantId) => setItems((cur) => cur.filter((i) => i.variantId !== variantId)), []);
  const changeVariant = useCallback((oldId, v) => {
    setItems((cur) => {
      const item = cur.find((i) => i.variantId === oldId);
      if (!item) return cur;
      const rest = cur.filter((i) => i.variantId !== oldId);
      const existing = rest.find((i) => i.variantId === v.id);
      if (existing) return rest.map((i) => (i.variantId === v.id ? { ...i, qty: Math.min(50, i.qty + item.qty) } : i));
      return [...rest, { ...item, variantId: v.id, grams: v.grams, price: v.price, unavailable: !v.available }];
    });
  }, []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const live = items.filter((i) => !i.unavailable);
    return {
      items, ready, add, setQty, remove, changeVariant, clear,
      count: items.reduce((a, i) => a + i.qty, 0),
      subtotal: live.reduce((a, i) => a + i.qty * i.price, 0),
      grams: live.reduce((a, i) => a + i.qty * i.grams, 0),
      qtyOf: (variantId) => items.find((i) => i.variantId === variantId)?.qty || 0,
    };
  }, [items, ready, add, setQty, remove, changeVariant, clear]);

  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export const useCart = () => useContext(CartCtx);
