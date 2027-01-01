import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Package,
  Plane,
  RotateCcw,
  ShieldCheck,
  Truck,
  Wallet,
} from 'lucide-react';
import { LandingNavbar } from '@/components/LandingInteractive';
import { LandingFooter } from '@/components/LandingFooter';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://speedxpress.in';

export const metadata: Metadata = {
  title: 'Courier Services — By Road, Air & Premium',
  description:
    'Explore Speed Express domestic courier services from Mumbai: economical By Road surface cargo, fast By Air priority, Premium next-day delivery, COD support, reverse pickups, and GST billing.',
  alternates: { canonical: '/services' },
  openGraph: {
    title: 'Courier Services | Speed Express',
    description:
      'Compare By Road, By Air, and Premium domestic shipping options across India from Saki Naka, Andheri East, Mumbai.',
    url: `${SITE_URL}/services`,
    images: [{ url: '/brand/icon-512.png', width: 512, height: 512, alt: 'Speed Express' }],
  },
};

const TIERS = [
  {
    icon: Truck,
    name: 'By Road (Surface)',
    badge: 'Most Economical',
    desc: 'Best for regular orders, garments, hardware spares, and heavy boxes where cost per kg matters more than overnight speed.',
    points: [
      'Lower rate per 500 g slab',
      'Metro transit in 3–4 business days',
      'COD available on serviceable pincodes',
    ],
  },
  {
    icon: Plane,
    name: 'By Air (Priority)',
    badge: 'Fastest Balance',
    desc: 'Direct evening handoffs from Saki Naka near Mumbai Airport T2 to keep urgent parcels moving quickly to major cities.',
    points: [
      'Metro transit in 1–2 business days',
      'Best for electronics, gifts & urgent docs',
      'Live milestone scans on tracking link',
    ],
  },
  {
    icon: Crown,
    name: 'Premium Express',
    badge: 'Priority Handling',
    desc: 'Designed for high-value shipments, time-critical business deliveries, and key customer accounts needing priority sorting.',
    points: [
      'Next-day delivery on top metro lanes',
      'Priority hub sort & tamper-proof handling',
      'Dedicated NDR follow-up support',
    ],
  },
];

const CAPABILITIES = [
  {
    icon: Plane,
    title: 'Domestic Air Express',
    desc: 'Time-sensitive parcels flown between Mumbai, Delhi NCR, Bengaluru, Hyderabad, Chennai, and Kolkata.',
  },
  {
    icon: Truck,
    title: 'Surface Cargo & Heavy Boxes',
    desc: 'Direct highway linehaul for apparel cartons, spare parts, and shipments above 2 kg.',
  },
  {
    icon: Wallet,
    title: 'Cash on Delivery (COD)',
    desc: 'Collect payment at the doorstep with clear deduction slips and wallet ledger reconciliation.',
  },
  {
    icon: RotateCcw,
    title: 'Reverse Pickups & RTO',
    desc: 'Handle buyer exchanges, damaged returns, and failed delivery reattempts from one screen.',
  },
  {
    icon: Package,
    title: 'Bulk Orders & 4×6 Labels',
    desc: 'Book multiple parcels together, check volumetric slabs, and print thermal shipping labels fast.',
  },
  {
    icon: ShieldCheck,
    title: 'Team Logins & GST Billing',
    desc: 'Separate access for packing staff, finance, and admins with clean monthly GST invoices.',
  },
];

const TRANSIT_ROWS = [
  { zone: 'Mumbai & MMR (Intra-city)', air: 'Same / Next day', surface: '1–2 business days', cod: 'Available' },
  { zone: 'Maharashtra & Gujarat (Regional)', air: '1–2 business days', surface: '2–3 business days', cod: 'Available' },
  { zone: 'Metro to Metro (Delhi, BLR, HYD, MAA, CCU)', air: '1–2 business days', surface: '3–4 business days', cod: 'Available' },
  { zone: 'Rest of India (Tier 2 & Tier 3 towns)', air: '2–4 business days', surface: '4–6 business days', cod: 'Pin-code based' },
  { zone: 'North-East, J&K & Special Zones', air: '4–6 business days', surface: '6–9 business days', cod: 'Pin-code based' },
];

export default function ServicesPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE_URL}/services` },
        ],
      },
      {
        '@type': 'Service',
        serviceType: 'Domestic Courier & Parcel Delivery',
        provider: { '@type': 'Organization', name: 'Speed Express', url: SITE_URL },
        areaServed: 'IN',
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Domestic Shipping Modes',
          itemListElement: TIERS.map((t) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: t.name, description: t.desc },
          })),
        },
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
        {/* Header */}
        <section className="bg-gradient-to-b from-brand-50 via-white to-white py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-slate-500">
              <Link href="/" className="hover:text-brand-700">Home</Link>
              <span className="mx-2">/</span>
              <span className="font-semibold text-brand-900">Services</span>
            </nav>
            <div className="max-w-3xl">
              <span className="inline-flex rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-600">
                Courier Services
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-brand-950 sm:text-5xl">
                Domestic parcel shipping built around speed and budget
              </h1>
              <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
                Pick the right mode for every order — economical Road cargo, fast Air priority, or
                Premium next-day dispatch from our Saki Naka, Andheri East hub in Mumbai.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/rates" className="btn-primary">
                  Check Shipping Rates <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/contact" className="btn-secondary">
                  Visit Mumbai Hub
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 3 Core Modes */}
        <section id="tiers" className="scroll-mt-20 bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mb-10 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
                Three Service Modes
              </span>
              <h2 className="mt-2 text-2xl font-extrabold text-brand-950 sm:text-3xl">
                Choose By Road, By Air, or Premium
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {TIERS.map((tier) => {
                const Icon = tier.icon;
                return (
                  <article
                    key={tier.name}
                    className="surface-card flex flex-col justify-between p-6 transition hover:border-brand-300 hover:shadow-card"
                  >
                    <div>
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
                          <Icon className="h-6 w-6" />
                        </div>
                        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700">
                          {tier.badge}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-brand-950">{tier.name}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">{tier.desc}</p>
                      <ul className="mt-4 space-y-2 text-sm text-slate-700">
                        {tier.points.map((pt) => (
                          <li key={pt} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 border-t border-slate-100 pt-4">
                      <Link
                        href="/rates"
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-950"
                      >
                        Estimate {tier.name.split(' (')[0]} cost <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section className="bg-brand-50/50 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-2xl font-extrabold text-brand-950 sm:text-3xl">
                Included across your business account
              </h2>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {CAPABILITIES.map((c) => {
                const Icon = c.icon;
                return (
                  <article key={c.title} className="surface-card p-6">
                    <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-brand-950">{c.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{c.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Transit Table */}
        <section id="transit-times" className="scroll-mt-20 bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
                  Estimated Timelines
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-brand-950 sm:text-3xl">
                  Typical delivery days from Mumbai
                </h2>
              </div>
              <Link href="/register" className="btn-primary py-2 text-xs sm:text-sm">
                Start Shipping <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="surface-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-brand-950 text-xs font-semibold uppercase tracking-wide text-brand-100">
                    <tr>
                      <th className="px-6 py-4">Destination Zone</th>
                      <th className="px-6 py-4">Air Express</th>
                      <th className="px-6 py-4">Surface Mode</th>
                      <th className="px-6 py-4">COD Availability</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {TRANSIT_ROWS.map((row) => (
                      <tr key={row.zone} className="hover:bg-brand-50/40">
                        <td className="px-6 py-4 font-semibold text-brand-950">{row.zone}</td>
                        <td className="px-6 py-4 text-slate-700">{row.air}</td>
                        <td className="px-6 py-4 text-slate-700">{row.surface}</td>
                        <td className="px-6 py-4">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                            {row.cod}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Transit estimates start after pickup scan and exclude Sundays, public holidays, and
              weather disruptions.
            </p>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
