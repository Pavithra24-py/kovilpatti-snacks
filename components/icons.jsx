const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
export const CartIcon = (p) => (<svg viewBox="0 0 24 24" width="22" height="22" {...base} {...p}><path d="M6 6h15l-1.5 9h-12z" /><path d="M6 6 5 3H2" /><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /></svg>);
export const HomeIcon = (p) => (<svg viewBox="0 0 24 24" width="22" height="22" {...base} {...p}><path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z" /></svg>);
export const ReceiptIcon = (p) => (<svg viewBox="0 0 24 24" width="22" height="22" {...base} {...p}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></svg>);
export const ChatIcon = (p) => (<svg viewBox="0 0 24 24" width="22" height="22" {...base} {...p}><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" /><path d="M9 9.5c.5 2 2.5 4 4.5 4.5l1.2-1.2 1.8.8" /></svg>);
export const SearchIcon = (p) => (<svg viewBox="0 0 24 24" width="18" height="18" {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>);
export const BackIcon = (p) => (<svg viewBox="0 0 24 24" width="20" height="20" {...base} strokeWidth={2.2} {...p}><path d="M15 5l-7 7 7 7" /></svg>);
export const PinIcon = (p) => (<svg viewBox="0 0 24 24" width="14" height="14" {...base} {...p}><path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>);
export const TruckIcon = (p) => (<svg viewBox="0 0 24 24" width="20" height="20" {...base} {...p}><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" /><circle cx="7" cy="18" r="1.8" /><circle cx="17" cy="18" r="1.8" /></svg>);
export const TrashIcon = (p) => (<svg viewBox="0 0 24 24" width="18" height="18" {...base} {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>);
export const CheckIcon = (p) => (<svg viewBox="0 0 24 24" width="24" height="24" {...base} strokeWidth={3} {...p}><path d="m5 12 5 5L19 7" /></svg>);
export const ClockIcon = (p) => (<svg viewBox="0 0 24 24" width="24" height="24" {...base} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>);
export const PhoneIcon = (p) => (<svg viewBox="0 0 24 24" width="20" height="20" {...base} {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" /></svg>);

export const UserIcon = (p) => (<svg viewBox="0 0 24 24" width="22" height="22" {...base} {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>);

export function LogoMark({ size = 40, bg = '#E8B33C', fg = '#7A1515' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill={bg} />
      <path d="M50 50 A3 3 0 0 1 56 50 A6 6 0 0 1 44 50 A9 9 0 0 1 62 50 A12 12 0 0 1 38 50 A15 15 0 0 1 68 50 A18 18 0 0 1 32 50 A21 21 0 0 1 74 50" fill="none" stroke={fg} strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
