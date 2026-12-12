// Orders placed from this phone are remembered on the phone (code + private token).
const KEY = 'ks_my_orders_v1';
export function loadMyOrders() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
export function rememberOrder(code, token) {
  const list = loadMyOrders().filter((o) => o.code !== code);
  list.unshift({ code, token });
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30))); } catch {}
}
