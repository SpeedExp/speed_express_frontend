import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Navigation,
  Truck,
} from 'lucide-react';
import { LandingNavbar } from '@/components/LandingInteractive';
import { LandingFooter } from '@/components/LandingFooter';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://speedxpress.in';
const MAP_DIRECTIONS_URL = 'https://maps.app.goo.gl/sZxdqoLe1oTRJTYd9';
const MAP_EMBED_URL =
  'https://maps.google.com/maps?q=19.0935703,72.8875443&z=17&output=embed';

export const metadata: Metadata = {
  title: 'Contact & Saki Naka Mumbai Dispatch Hub',
  description:
    'Visit Speed Express at Saki Naka, Andheri East, Mumbai 400072 (near Airport T2). Open Monday to Saturday, 10:00 AM – 10:00 PM IST. Get Google Maps directions and pickup support.',
  alternates: { canonical: '/contact' },
  openGraph: {
    title: 'Contact Speed Express — Saki Naka, Mumbai',
    description:
      'Drop-off counter address, timings (10 AM – 10 PM), Google Maps directions, and online support email.',
    url: `${SITE_URL}/contact`,
    images: [{ url: '/brand/icon-512.png', width: 512, height: 512, alt: 'Speed Express' }],
  },
};

const PICKUP_AREAS = [
  'Saki Naka',
  'Andheri East',
  'Marol & MIDC',
  'Powai & Chandivali',
  'Chakala & JB Nagar',
  'Ghatkopar West',
  'Kurla & Kalina',
  'Vikhroli (LBS Marg)',
  'Asalpha & Saki Vihar',
  'Airport Road (T2)',
];

export default function ContactPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Contact', item: `${SITE_URL}/contact` },
        ],
      },
      {
        '@type': 'LocalBusiness',
        '@id': `${SITE_URL}/#dispatch-hub`,
        name: 'Speed Express — Saki Naka Dispatch Hub',
        url: `${SITE_URL}/contact`,
        email: 'speedexpress072@gmail.com',
        image: `${SITE_URL}/brand/icon-512.png`,
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Saki Naka, Andheri East, Mumbai',
          addressRegion: 'Maharashtra',
          postalCode: '400072',
          addressCountry: 'IN',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: 19.0935703,
          longitude: 72.8875443,
        },
        hasMap: MAP_DIRECTIONS_URL,
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '10:00',
            closes: '22:00',
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingNavbar />

      <main>
        <section className="bg-gradient-to-b from-brand-50 via-white to-white py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-slate-500">
              <Link href="/" className="hover:text-brand-700">Home</Link>
              <span className="mx-2">/</span>
              <span className="font-semibold text-brand-900">Contact &amp; Hub</span>
            </nav>

            <div className="mb-10 max-w-3xl">
              <span className="inline-flex rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-600">
                Contact Us
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-brand-950 sm:text-5xl">
                Visit our Saki Naka dispatch counter in Mumbai
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Drop off urgent parcels, confirm box weight and rates in person, or talk to us
                about daily business pickups around Andheri East and Mumbai Airport (T2).
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="surface-card p-5">
                <MapPin className="h-5 w-5 text-brand-600" />
                <h2 className="mt-3 text-sm font-bold text-brand-950">Dispatch Address</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Saki Naka, Andheri East, Mumbai, Maharashtra 400072
                </p>
              </div>
              <div className="surface-card p-5">
                <Clock className="h-5 w-5 text-brand-600" />
                <h2 className="mt-3 text-sm font-bold text-brand-950">Shop Hours</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Monday – Saturday
                  <br />
                  10:00 AM – 10:00 PM IST
                </p>
              </div>
              <div className="surface-card p-5">
                <Truck className="h-5 w-5 text-brand-600" />
                <h2 className="mt-3 text-sm font-bold text-brand-950">Same-Evening Cut-Off</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Drop off before 6:30 PM for same-evening Mumbai hub dispatch.
                </p>
              </div>
              <div className="surface-card p-5">
                <Mail className="h-5 w-5 text-brand-600" />
                <h2 className="mt-3 text-sm font-bold text-brand-950">Online Support</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  <a
                    href="mailto:speedexpress072@gmail.com"
                    className="font-semibold text-brand-700 hover:text-brand-950"
                  >
                    speedexpress072@gmail.com
                  </a>
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-brand-50/50 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="surface-card overflow-hidden">
              <div className="grid lg:grid-cols-12">
                <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-5">
                  <div>
                    <h2 className="text-2xl font-extrabold text-brand-950">
                      Nearby Mumbai pickup areas
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      Our counter connects easily with shops, D2C brands, and offices across these
                      local areas:
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {PICKUP_AREAS.map((area) => (
                        <span
                          key={area}
                          className="inline-flex items-center gap-1.5 rounded-full border border-brand-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-brand-900"
                        >
                          <MapPin className="h-3 w-3 text-brand-600" />
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <a
                      href={MAP_DIRECTIONS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary"
                    >
                      <Navigation className="h-4 w-4" /> Get Directions
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <Link href="/track" className="btn-secondary">
                      Track a Parcel <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>

                <div className="min-h-[340px] bg-slate-100 lg:col-span-7 lg:min-h-[440px]">
                  <iframe
                    title="Speed Express Dispatch Hub Location — Saki Naka, Andheri East, Mumbai"
                    src={MAP_EMBED_URL}
                    className="h-full min-h-[340px] w-full border-0 lg:min-h-[440px]"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
