export const STATUSES = [
  { key: 'placed', label: 'Order placed' },
  { key: 'confirmed', label: 'Order confirmed' },
  { key: 'supplier_ordered', label: 'Supplier order placed' },
  { key: 'supplier_processing', label: 'Supplier processing' },
  { key: 'ready', label: 'Ready for dispatch' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'out_for_delivery', label: 'Out for delivery' },
  { key: 'delivered', label: 'Delivered' },
];
export const CANCELLED = { key: 'cancelled', label: 'Cancelled' };
export const ALL_STATUSES = [...STATUSES, CANCELLED];
export const STATUS_KEYS = ALL_STATUSES.map((s) => s.key);
export const statusLabel = (k) => (ALL_STATUSES.find((s) => s.key === k) || { label: k }).label;
export const statusIndex = (k) => STATUSES.findIndex((s) => s.key === k);
// Orders can be cancelled until they are shipped.
export const canCancel = (k) => ['placed', 'confirmed', 'supplier_ordered', 'supplier_processing', 'ready'].includes(k);

export const SUPPLIER_STATUSES = [
  { key: 'placed', label: 'Placed with supplier' },
  { key: 'confirmed', label: 'Supplier confirmed' },
  { key: 'shipped', label: 'Shipped by supplier' },
  { key: 'received', label: 'Received' },
  { key: 'cancelled', label: 'Cancelled' },
];
export const supplierStatusLabel = (k) => (SUPPLIER_STATUSES.find((s) => s.key === k) || { label: k }).label;

// ---- What customers see: no supplier details ----
// The two supplier steps are shown to customers as one step, "Preparing your order".
export const CUSTOMER_STEPS = [
  { key: 'placed', label: 'Order placed', statuses: ['placed'] },
  { key: 'confirmed', label: 'Order confirmed', statuses: ['confirmed'] },
  { key: 'preparing', label: 'Preparing your order', statuses: ['supplier_ordered', 'supplier_processing'] },
  { key: 'ready', label: 'Ready for dispatch', statuses: ['ready'] },
  { key: 'shipped', label: 'Shipped', statuses: ['shipped'] },
  { key: 'out_for_delivery', label: 'Out for delivery', statuses: ['out_for_delivery'] },
  { key: 'delivered', label: 'Delivered', statuses: ['delivered'] },
];
export const customerStepIndex = (k) => CUSTOMER_STEPS.findIndex((s) => s.statuses.includes(k));
export const customerStepKey = (k) => (k === 'cancelled' ? 'cancelled' : (CUSTOMER_STEPS.find((s) => s.statuses.includes(k)) || { key: k }).key);
export const customerLabel = (k) => (k === 'cancelled' ? 'Cancelled' : (CUSTOMER_STEPS.find((s) => s.key === k || s.statuses.includes(k)) || { label: statusLabel(k) }).label);
// Customers can cancel by themselves only before the shop has ordered stock from the supplier.
export const customerCanCancel = (o) => o.status === 'placed' || (o.status === 'confirmed' && !o.supplier_order_id);
