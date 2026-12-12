import { statusLabel } from '@/lib/status';
const TONE = {
  placed: 'bg-[#FFE7C2] text-[#7A4A00]', confirmed: 'bg-[#E3ECFA] text-[#1F3F7A]', supplier_ordered: 'bg-[#EFE3FA] text-[#4F1F7A]',
  supplier_processing: 'bg-[#EFE3FA] text-[#4F1F7A]', ready: 'bg-[#E0F2F1] text-[#00574F]', shipped: 'bg-[#E0F2F1] text-[#00574F]',
  out_for_delivery: 'bg-[#E0F2F1] text-[#00574F]', delivered: 'bg-[#E6F2E8] text-[#1F6B35]', cancelled: 'bg-[#F6E3E3] text-[#7A1515]',
};
export default function StatusBadge({ status }) {
  return <span className={`chip whitespace-nowrap ${TONE[status] || 'bg-gray-100'}`}>{statusLabel(status)}</span>;
}
