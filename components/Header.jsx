import Link from 'next/link';

const LOGO = `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/logo.png`;

export function TopBar({ title, subtitle, link }) {
  return (
    <div className="topbar">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={LOGO} alt="RDA AIIMS Kalyani logo" />
      <div className="org">{title}<small>{subtitle}</small></div>
      <div className="right"><Link href={link.href}>{link.label}</Link></div>
    </div>
  );
}

export function GiftArt() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <rect x="30" y="82" width="140" height="104" rx="10" fill="#fff" />
      <rect x="22" y="62" width="156" height="34" rx="9" fill="#e4dff4" />
      <rect x="88" y="62" width="24" height="124" fill="#f5c518" />
      <path d="M100 62c-18-30-52-34-52-14 0 14 28 16 52 14zM100 62c18-30 52-34 52-14 0 14-28 16-52 14z"
        fill="none" stroke="#f5c518" strokeWidth="9" strokeLinejoin="round" />
      <circle cx="100" cy="60" r="9" fill="#f5c518" />
      <g fill="#fff">
        <circle cx="16" cy="28" r="3" /><circle cx="184" cy="22" r="4" /><circle cx="162" cy="46" r="2.5" />
        <circle cx="40" cy="12" r="2" /><circle cx="190" cy="120" r="2" />
      </g>
    </svg>
  );
}
