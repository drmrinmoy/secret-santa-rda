import Link from 'next/link';

export default function Footer({ admin }) {
  return (
    <footer>
      <div className="wrap">
        <span>Resident Doctors' Association, AIIMS Kalyani · Reg No. S0060892 of 2025-2026</span>
        {admin ? <Link href="/">Back to resident page</Link> : <span>rda.aiimskalyani@gmail.com</span>}
      </div>
    </footer>
  );
}
