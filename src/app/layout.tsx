import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Speed Express — Modern Multi-Tenant Courier & Logistics Platform',
  description:
    'Ship smarter across India with Speed Express. Compare courier rates, book AWBs in seconds, track parcels live, manage NDR/RTO, and reconcile COD wallets effortlessly.',
  icons: {
    icon: '/brand/favicon.png',
    apple: '/brand/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b2e5c',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
