'use client';
import { useEffect } from 'react';
export default function MarkSeen({ orderId, action }) {
  useEffect(() => { const fd = new FormData(); fd.set('orderId', String(orderId)); action(fd); }, [orderId, action]);
  return null;
}
