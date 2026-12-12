'use client';
import { useEffect } from 'react';
import { rememberOrder } from '@/lib/myorders';
export default function Remember({ code, token }) {
  useEffect(() => { rememberOrder(code, token); }, [code, token]);
  return null;
}
