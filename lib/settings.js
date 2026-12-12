import { query } from './db';

export async function getSettings() {
  const rows = await query('select key, value from settings');
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    shopName: s.shop_name || 'Kovilpatti Snacks',
    whatsapp: (s.whatsapp_number || '').replace(/\D/g, ''),
    upiId: s.upi_id || '',
    upiName: s.upi_name || s.shop_name || '',
    deliveryFee: parseInt(s.delivery_fee || '0', 10) || 0,
    freeAbove: parseInt(s.free_delivery_above || '0', 10) || 0,
    processingText: s.processing_text || '2–4 days',
    deliveryArea: s.delivery_area || 'Chennai',
    maxQty: parseInt(s.max_qty_per_item || '50', 10) || 50,
  };
}

export function deliveryFeeFor(subtotal, s) {
  if (subtotal <= 0) return 0;
  if (s.freeAbove > 0 && subtotal > s.freeAbove) return 0;
  return s.deliveryFee;
}
