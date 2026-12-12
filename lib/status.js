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
