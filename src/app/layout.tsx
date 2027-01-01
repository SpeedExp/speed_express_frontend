import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://speedxpress.in';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Speed Express | Domestic Courier & Business Shipping from Mumbai',
    template: '%s | Speed Express',
  },
  description:
    'Send domestic parcels and COD orders across India from our Saki Naka, Andheri East, Mumbai dispatch hub. Check shipping rates, book AWBs, track parcels live, and print labels in one dashboard.',
  keywords: [
    'Speed Express courier',
    'courier service Andheri East',
    'courier service Saki Naka Mumbai',
    'domestic parcel booking India',
    'COD shipping platform',
    'AWB parcel tracking',
    'business shipping software Mumbai',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: 'Speed Express',
    title: 'Speed Express | Domestic Courier & Business Shipping from Mumbai',
    description:
      'Compare air and surface courier rates, book pickups, track AWB numbers live, and manage COD settlements from one simple panel.',
    images: [
      {
        url: '/brand/icon-512.png',
        width: 512,
        height: 512,
        alt: 'Speed Express courier logo',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Speed Express | Domestic Courier & Parcel Tracking',
    description:
      'Fast domestic air and surface shipping, COD support, and live AWB tracking across India.',
    images: ['/brand/icon-512.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
    },
  },
  icons: {
    icon: [
      { url: '/brand/favicon-48.png', sizes: '48x48', type: 'image/png' },
      { url: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: ['/brand/favicon-48.png'],
    apple: [{ url: '/brand/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b2e5c',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={inter.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
