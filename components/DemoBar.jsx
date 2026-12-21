'use client';
import { usePathname } from 'next/navigation';
import { DEMO } from '../lib/api.js';

export default function DemoBar() {
  const path = usePathname() || '';
  if (!DEMO) return null;
  return (
    <div className="demo">
      {path.includes('/admin')
        ? <>Demo mode: admin key is <b>demo</b>. Data is saved only in this browser.</>
        : <>Demo mode: data is saved only in this browser. Set NEXT_PUBLIC_SANTA_API_URL to go live.</>}
    </div>
  );
}
