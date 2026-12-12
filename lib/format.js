export const rupees = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
export function weight(g) {
  g = Number(g || 0);
  if (g >= 1000) return (g / 1000).toLocaleString('en-IN', { maximumFractionDigits: 2 }) + ' kg';
  return g + ' g';
}
export function dateTime(d) {
  return new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}
export function dateOnly(d) {
  return new Date(d).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
}
export function maskPhone(p) {
  p = String(p || '');
  return p.length >= 10 ? p.slice(0, 2) + 'XXX XXX' + p.slice(-2) : p;
}
