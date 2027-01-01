import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Package,
  PackageCheck,
  Phone,
  Plane,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { LandingFooter } from '@/components/LandingFooter';
import {
  FaqAccordion,
  HeroTrackForm,
  LandingNavbar,
  QuickRateEstimator,
} from '@/components/LandingInteractive';

const MAP_DIRECTIONS_URL = 'https://maps.app.goo.gl/sZxdqoLe1oTRJTYd9';
const MAP_EMBED_URL =
  'https://maps.google.com/maps?q=19.0935703,72.8875443&z=17&output=embed';

const SERVICES = [
  {
    icon: Plane,
    title: 'Domestic Air Express',
    desc: 'Time-sensitive parcels flown between Mumbai, Delhi NCR, Bengaluru, Hyderabad, Chennai, and Kolkata for 1–2 day metro delivery.',
  },
  {
    icon: Truck,
    title: 'Surface Cargo & Heavy Boxes',
    desc: 'Lower per-kg rates for apparel cartons, hardware spares, and orders above 2 kg moving via direct highway linehaul.',
  },
  {
    icon: Wallet,
    title: 'Cash on Delivery (COD)',
    desc: 'Collect payment at the customer doorstep with clear deduction slips, wallet statements, and scheduled bank remittance.',
  },
  {
    icon: RotateCcw,
    title: 'Reverse Pickups & RTO',
    desc: 'Arrange return pickups for exchanges or damaged items and manage failed deliveries before parcels bounce back.',
  },
  {
    icon: Package,
    title: 'Bulk Orders & Labels',
    desc: 'Upload batch orders, auto-calculate volumetric slabs, and print thermal 4×6 shipping labels straight from your browser.',
  },
  {
    icon: ShieldCheck,
    title: 'Team Accounts & GST Bills',
    desc: 'Give operations, finance, and support staff separate logins while keeping monthly GST invoices and ledger entries clean.',
  },
];

const TRANSIT_ROWS = [
  { zone: 'Mumbai & MMR (Intra-city)', air: 'Same / Next day', surface: '1–2 business days', cod: 'Available' },
  { zone: 'Maharashtra & Gujarat (Regional)', air: '1–2 business days', surface: '2–3 business days', cod: 'Available' },
  { zone: 'Metro to Metro (Delhi, BLR, HYD, MAA, CCU)', air: '1–2 business days', surface: '3–4 business days', cod: 'Available' },
  { zone: 'Rest of India (Tier 2 & Tier 3 towns)', air: '2–4 business days', surface: '4–6 business days', cod: 'Pin-code based' },
  { zone: 'North-East, J&K & Special Zones', air: '4–6 business days', surface: '6–9 business days', cod: 'Pin-code based' },
];

const SHIPPER_TYPES = [
  {
    icon: Store,
    title: 'D2C & Instagram Sellers',
    desc: 'Stop writing slips by hand. Book prepaid or COD orders in seconds and share a live tracking page with every buyer.',
  },
  {
    icon: Building2,
    title: 'Wholesalers & B2B Traders',
    desc: 'Dispatch cartons from Andheri East & Saki Naka across state markets with proper GST billing and box-level tracking.',
  },
  {
    icon: Package,
    title: 'Everyday Walk-in Shippers',
    desc: 'Send documents, gifts, electronics, or personal luggage safely across India with pickup support near Mumbai Airport T2.',
  },
];

const POPULAR_ROUTES = [
  { route: 'Mumbai to Delhi NCR', air: '1–2 days', road: '3–4 days' },
  { route: 'Mumbai to Bengaluru', air: '1–2 days', road: '3–4 days' },
  { route: 'Mumbai to Hyderabad', air: '1–2 days', road: '2–3 days' },
  { route: 'Mumbai to Pune', air: 'Next day', road: '1–2 days' },
  { route: 'Mumbai to Ahmedabad', air: '1–2 days', road: '2 days' },
  { route: 'Mumbai to Kolkata', air: '2 days', road: '4–5 days' },
];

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

const FAQS = [
  {
    question: 'How is courier shipping weight calculated?',
    answer:
      'Courier companies charge whichever is higher: actual scale weight or volumetric weight. Multiply Length × Breadth × Height (in cm) and divide by 5,000 to get the volumetric weight in kg. Billing rounds up to the next 500 g slab.',
  },
  {
    question: 'Can I check Road, Air, and Premium charges before booking?',
    answer:
      'Yes. Use the Shipping Cost Check box at the top of this page. Pick By Road, By Air, or Premium, enter both pincodes, box weight, and size (L × B × H) to see estimated pricing with 18% GST included.',
  },
  {
    question: 'What is the last drop-off time for same-evening dispatch?',
    answer:
      'Our Saki Naka counter is open Monday to Saturday from 10:00 AM to 10:00 PM IST. Parcels dropped off and billed before 6:30 PM usually go out on the same evening linehaul; later drops move in the next morning batch.',
  },
  {
    question: 'Do you support Cash on Delivery (COD) for online stores?',
    answer:
      'Yes. COD is available on most serviceable Indian pincodes. After a parcel is delivered and settled by the courier partner, the collected amount is recorded inside your Speed Express wallet ledger.',
  },
  {
    question: 'What happens if a buyer misses delivery?',
    answer:
      'The shipment appears in your NDR (Non-Delivery Report) list so you can confirm the buyer phone number or delivery slot and request another attempt before the parcel returns to origin (RTO).',
  },
  {
    question: 'Can my staff use separate logins for one business?',
    answer:
      'Yes. Owners can add operations, finance, and support staff under one business account with separate roles, so packing staff can print labels without viewing bank or billing settings.',
  },
  {
    question: 'Where is the Speed Express dispatch counter in Mumbai?',
    answer:
      'Our dispatch counter is in Saki Naka, Andheri East, Mumbai 400072, close to Mumbai International Airport (T2). Use the map below to open directions directly in Google Maps.',
  },
];

const COURIER_NETWORK = [
  'SpeedX Air Priority',
  'SpeedX Smart Surface',
  'Blue Dart Apex',
  'Delhivery Surface',
  'Xpressbees Standard',
];

export default function LandingPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://speedxpress.in/#organization',
        name: 'Speed Express',
        url: 'https://speedxpress.in',
        logo: 'https://speedxpress.in/brand/icon-512.png',
        email: 'speedexpress072@gmail.com',
        areaServed: 'IN',
      },
      {
        '@type': 'LocalBusiness',
        '@id': 'https://speedxpress.in/#dispatch-hub',
        name: 'Speed Express — Saki Naka Dispatch Hub',
        url: 'https://speedxpress.in',
        image: 'https://speedxpress.in/brand/icon-512.png',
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
      {
        '@type': 'WebSite',
        url: 'https://speedxpress.in',
        name: 'Speed Express',
        potentialAction: {
          '@type': 'SearchAction',
          target: 'https://speedxpress.in/track?awb={search_term_string}',
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQS.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: f.answer,
          },
        })),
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
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white pb-8 pt-10 sm:pb-10 sm:pt-14">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 right-0 h-[420px] w-[420px] rounded-full bg-cyanbrand-400/15 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-40 h-[340px] w-[340px] rounded-full bg-brand-400/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10 xl:gap-12">
              <div className="lg:col-span-6 lg:pt-4 xl:col-span-7">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-700 shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-cyanbrand-500" />
                  Saki Naka, Andheri East, Mumbai • Pan-India Dispatch
                </div>
                <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-brand-950 sm:text-5xl lg:text-[54px]">
                  Ship parcels across India with{' '}
                  <span className="bg-gradient-to-r from-brand-600 to-cyanbrand-500 bg-clip-text text-transparent">
                    Speed Express
                  </span>
                </h1>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                  Book domestic air and surface shipments, compare courier charges before you
                  dispatch, handle Cash on Delivery orders, and track every AWB number live — built
                  for Mumbai sellers, wholesalers, and growing online brands.
                </p>

                <HeroTrackForm />

                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-brand-600" /> No monthly lock-in
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-brand-600" /> 4×6 thermal label printing
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-brand-600" /> Prepaid &amp; COD support
                  </span>
                </div>
              </div>

              {/* Right Shipping Cost Check Card */}
              <div id="rate-check" className="scroll-mt-24 lg:col-span-6 xl:col-span-5">
                <QuickRateEstimator variant="hero" />
              </div>
            </div>

            {/* Courier Network Strip */}
            <div className="mt-10 rounded-2xl border border-brand-100 bg-brand-50/60 px-6 py-4 sm:mt-12">
              <p className="mb-3 text-center text-[11px] font-bold uppercase tracking-widest text-slate-500">
                Supported Domestic Courier Services
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
                {COURIER_NETWORK.map((name) => (
                  <span
                    key={name}
                    className="rounded-xl border border-brand-200/70 bg-white px-4 py-2 text-xs font-bold text-brand-900 shadow-sm sm:text-sm"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Live Dispatch Showcase */}
        <section id="live-dispatch" className="scroll-mt-20 bg-white pb-14 pt-8 sm:pb-16 sm:pt-10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-6">
                <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-600">
                  <span className="h-2 w-2 rounded-full bg-cyanbrand-500" />
                  Live Dispatch
                </span>
                <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-brand-950 sm:text-4xl">
                  Track every parcel from Mumbai pickup to doorstep
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                  Monitor real-time scan milestones across air and surface routes, resolve failed
                  delivery attempts early through our NDR desk, and keep buyers informed at every
                  step.
                </p>

                <div className="mt-6 space-y-3">
                  {[
                    {
                      icon: Clock,
                      title: 'Real-time milestone scans',
                      desc: 'Every pickup, hub scan, air transit, and out-for-delivery event updates automatically on the tracking link.',
                    },
                    {
                      icon: RotateCcw,
                      title: 'Proactive NDR desk',
                      desc: 'Reach unreachable buyers quickly and schedule fresh delivery attempts before parcels turn into RTO.',
                    },
                    {
                      icon: Plane,
                      title: 'Direct Airport T2 corridor',
                      desc: 'Fast evening handoffs from Saki Naka, Andheri East to metro air cargo routes across India.',
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        className="flex items-start gap-3.5 rounded-2xl border border-brand-100/90 bg-brand-50/40 p-3.5"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-brand-950">{item.title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link href="/track" className="btn-primary">
                    Track a Parcel
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a href="#dispatch-hub" className="btn-secondary">
                    <MapPin className="h-4 w-4" />
                    View Hub Map
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-6 text-white shadow-2xl sm:p-8">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-cyanbrand-400/20 blur-3xl"
                  />
                  <div className="relative">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
                      <BrandLogo variant="dark" layout="horizontal" height={28} />
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cyanbrand-400/20 px-3 py-1 text-[11px] font-semibold text-cyanbrand-400">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyanbrand-400" />
                        LIVE DISPATCH
                      </span>
                    </div>

                    <div className="space-y-4">
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-brand-200">
                          <span className="font-mono">AWB • SXA904821736</span>
                          <span className="font-semibold text-cyanbrand-400">In Transit</span>
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-bold">Mumbai → New Delhi</p>
                            <p className="text-xs text-brand-200/80">
                              SpeedX Air Priority • 0.5 kg
                            </p>
                          </div>
                          <span className="shrink-0 rounded-xl bg-brand-600/40 px-2.5 py-1 text-xs font-bold">
                            ₹118
                          </span>
                        </div>
                        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-brand-400 to-cyanbrand-400" />
                        </div>
                        <div className="mt-2 grid grid-cols-4 gap-1 text-[10px] text-brand-200/80">
                          <span>Picked Up</span>
                          <span className="text-center">Hub Scan</span>
                          <span className="text-center font-semibold text-cyanbrand-400">In Air</span>
                          <span className="text-right">Delivery</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 sm:p-4">
                          <p className="text-[11px] uppercase tracking-wider text-brand-200">
                            First-Attempt Rate
                          </p>
                          <p className="mt-1 text-xl font-bold sm:text-2xl">96.8%</p>
                          <p className="mt-0.5 text-[11px] text-emerald-300">Active NDR desk</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 sm:p-4">
                          <p className="text-[11px] uppercase tracking-wider text-brand-200">
                            Metro Transit
                          </p>
                          <p className="mt-1 text-xl font-bold sm:text-2xl">1–2d</p>
                          <p className="mt-0.5 text-[11px] text-cyanbrand-400">By air cargo</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyanbrand-400/25 bg-cyanbrand-500/10 px-4 py-3 text-xs">
                        <span className="flex items-center gap-2 font-medium text-cyanbrand-400">
                          <MapPin className="h-4 w-4 shrink-0" /> Mumbai Airport T2 Corridor
                        </span>
                        <a
                          href="#dispatch-hub"
                          className="shrink-0 font-bold text-white underline underline-offset-2"
                        >
                          View Map
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Services */}
        <section id="services" className="scroll-mt-20 bg-brand-50/50 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
                Courier Services
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-950 sm:text-4xl">
                Built for daily dispatch without the guesswork
              </h2>
              <p className="mt-3 text-sm text-slate-600 sm:text-base">
                Whether you ship five parcels a week or five hundred cartons a day, every order,
                label, failed attempt, and wallet entry stays in one place.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICES.map((s) => {
                const Icon = s.icon;
                return (
                  <article
                    key={s.title}
                    className="surface-card group p-6 transition-all duration-200 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card"
                  >
                    <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="text-lg font-bold text-brand-950">{s.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Transit Times & Zones */}
        <section id="transit-times" className="scroll-mt-20 bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
                  Delivery Coverage
                </span>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-950">
                  Typical transit timelines from Mumbai
                </h2>
              </div>
              <Link href="/register" className="btn-secondary py-2 text-xs sm:text-sm">
                Book a Pickup <ArrowRight className="h-4 w-4" />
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
              weather or customs disruptions.
            </p>
          </div>
        </section>

        {/* Popular Routes & Mumbai Pickup Areas */}
        <section id="routes" className="scroll-mt-20 bg-brand-50/50 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="surface-card p-6 sm:p-8 lg:col-span-7">
                <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
                  Popular Domestic Lanes
                </span>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-950">
                  Common parcel routes from Mumbai
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Most daily bookings leave Andheri East toward major Indian cities by evening air
                  cargo or surface linehaul.
                </p>

                <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                  {POPULAR_ROUTES.map((item) => (
                    <a
                      key={item.route}
                      href="#rate-check"
                      className="flex items-center justify-between gap-3 rounded-xl border border-brand-100 bg-brand-50/40 px-4 py-3 transition hover:border-brand-300 hover:bg-brand-50"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-brand-950">{item.route}</p>
                        <p className="mt-0.5 text-[11px] text-slate-600">
                          Air: {item.air} • Road: {item.road}
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-brand-600" />
                    </a>
                  ))}
                </div>
              </div>

              <div className="surface-card flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
                    Local Pickup Coverage
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-brand-950">
                    Areas we serve around Saki Naka
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Drop off at our counter or ask for business pickup across nearby Andheri East
                    and suburban offices, shops, and godowns.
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

                <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-xs leading-relaxed text-slate-700">
                  <strong className="text-brand-950">Evening cut-off tip:</strong> Hand over
                  urgent parcels before <strong className="text-brand-950">6:30 PM</strong> so they
                  clear Mumbai hub sorting the same night. Our shop stays open until{' '}
                  <strong className="text-brand-950">10:00 PM</strong> for late drop-offs and
                  packing.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Who Ships With Us */}
        <section className="bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-3xl font-extrabold text-brand-950">
                Who uses Speed Express
              </h2>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {SHIPPER_TYPES.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="surface-card p-6">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-lg font-bold text-brand-950">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Practical Packing & Dispatch Guide */}
        <section id="packing-guide" className="scroll-mt-20 bg-brand-50/50 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
                Before You Ship
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-950">
                Simple packing checklist &amp; dispatch rules
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                A few quick checks before sealing your box prevent damage claims, weight disputes,
                and airport security holds.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <article className="surface-card p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <PackageCheck className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-brand-950">Safe Packing Tips</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    Use a strong carton that leaves zero rattle when shaken.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    Wrap breakable items in bubble sheet before placing inside.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    Seal top and bottom seams in an H-pattern with wide tape.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    Keep one address and phone copy inside the parcel too.
                  </li>
                </ul>
              </article>

              <article className="surface-card p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-brand-950">Restricted Items</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  For safety and airline rules, we cannot accept the following items in standard
                  domestic courier bags or boxes:
                </p>
                <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                  <li>• Petrol, paints, thinners, and flammable liquids</li>
                  <li>• Fireworks, gas cylinders, and pressurized aerosols</li>
                  <li>• Loose lithium batteries or power banks (by air)</li>
                  <li>• Cash, gold, loose jewellery, and legal contraband</li>
                  <li>• Open or leaking food, oil, and chemical containers</li>
                </ul>
              </article>

              <article className="surface-card p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                  <ReceiptText className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-brand-950">Weight &amp; Invoice Rules</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    Measure the outer box after taping — bulging sides add volumetric weight.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    Share an honest item value and GST bill for business shipments.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                    Keep an e-way bill ready if interstate goods value crosses ₹50,000.
                  </li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section id="faq" className="scroll-mt-20 bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 text-center">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
                Common Questions
              </span>
              <h2 className="mt-2 text-3xl font-extrabold text-brand-950">
                Shipping FAQs
              </h2>
            </div>
            <FaqAccordion items={FAQS} />
          </div>
        </section>

        {/* Dispatch Hub & Google Map (real physical presence for Local SEO & trust) */}
        <section id="dispatch-hub" className="scroll-mt-20 bg-brand-50/60 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="surface-card overflow-hidden">
              <div className="grid lg:grid-cols-12">
                <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-5">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                      <MapPin className="h-3.5 w-3.5" /> Drop-Off &amp; Dispatch Hub
                    </span>
                    <h2 className="mt-4 text-2xl font-extrabold text-brand-950 sm:text-3xl">
                      Visit our Mumbai dispatch counter
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">
                      Drop off urgent parcels, confirm commercial weight slabs, or discuss daily
                      business pickups right at our Saki Naka, Andheri East counter near Mumbai
                      International Airport (T2).
                    </p>

                    <div className="mt-6 space-y-4 text-sm text-slate-700">
                      <div className="flex items-start gap-3">
                        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                        <div>
                          <p className="font-bold text-brand-950">Location</p>
                          <p>Saki Naka, Andheri East, Mumbai, Maharashtra 400072</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                        <div>
                          <p className="font-bold text-brand-950">Dispatch Hours</p>
                          <p>Monday – Saturday, 10:00 AM to 10:00 PM IST</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                        <div>
                          <p className="font-bold text-brand-950">Online Support</p>
                          <p>speedexpress072@gmail.com</p>
                        </div>
                      </div>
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
                    <Link href="/register" className="btn-secondary">
                      Open Account
                    </Link>
                  </div>
                </div>

                <div className="min-h-[320px] bg-slate-100 lg:col-span-7 lg:min-h-[420px]">
                  <iframe
                    title="Speed Express Dispatch Hub Location — Saki Naka, Andheri East, Mumbai"
                    src={MAP_EMBED_URL}
                    className="h-full min-h-[320px] w-full border-0 lg:min-h-[420px]"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Closing Blue Banner */}
        <section className="px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
          <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-r from-brand-950 via-brand-800 to-brand-600 px-6 py-12 text-center text-white shadow-2xl sm:px-12 sm:py-16">
            <h2 className="text-2xl font-extrabold sm:text-4xl">
              Book your next parcel online with Speed Express
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-brand-100 sm:text-base">
              Create your seller workspace, add your pickup address, and generate shipping labels in
              minutes — on desktop or mobile.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-7 py-3 text-sm font-bold text-brand-900 shadow-lg transition hover:bg-brand-50 sm:w-auto"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/track"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-7 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20 sm:w-auto"
              >
                Track Existing AWB
              </Link>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
