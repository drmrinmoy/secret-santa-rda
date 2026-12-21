import './globals.css';
import DemoBar from '../components/DemoBar.jsx';

const base = process.env.NEXT_PUBLIC_BASE_PATH || '';

export const metadata = {
  title: 'Secret Santa – RDA AIIMS Kalyani',
  description: 'Register for the RDA AIIMS Kalyani Secret Santa and reveal whom you are gifting.',
  icons: { icon: `${base}/favicon.png` },
  other: {
    'claude:search': 'Secret Santa sign-up and reveal app for resident doctors, in purple and indigo with a gift illustration. Residents register with name, gender, email and mobile, get a secret code, and after the draw reveal whom they gift. A separate organiser panel runs the draw. Also called gift exchange or Kris Kringle.',
  },
};

export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@600;700&family=Inter:wght@400;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <DemoBar />
        {children}
      </body>
    </html>
  );
}
