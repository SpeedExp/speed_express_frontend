import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Navigation,
  Package,
  Phone,
  Plane,
  RotateCcw,
  ShieldCheck,
  Store,
  Truck,
  Wallet,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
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

const FAQS = [
  {
    question: 'How is courier shipping weight calculated?',
    answer:
      'Carriers charge whichever is higher between actual dead weight and volumetric weight. For domestic parcels, volumetric weight (in kg) is calculated as Length × Breadth × Height (in cm) divided by 5,000, rounded up to the next 500 g slab.',
  },
  {
    question: 'Do you support Cash on Delivery (COD) for online stores?',
    answer:
      'Yes. COD is available on most serviceable Indian pincodes. Once a shipment is delivered and reconciled by the courier partner, the collected amount appears directly inside your Speed Express wallet ledger.',
  },
  {
    question: 'What happens if a customer is unavailable during delivery?',
    answer:
      'The shipment moves into the NDR (Non-Delivery Report) desk inside your dashboard. You can confirm the buyer’s phone number or preferred time slot and request a fresh delivery attempt before initiating Return to Origin (RTO).',
  },
  {
    question: 'Can my team members use separate logins for one business?',
    answer:
      'Yes. Business owners can invite admins, managers, operations staff, finance users, and support agents under one workspace with role-based permissions so everyone only accesses what they need.',
  },
  {
    question: 'Where is the Speed Express dispatch counter located?',
    answer:
      'Our Mumbai dispatch location is in Saki Naka, Andheri East — close to Chhatrapati Shivaji Maharaj International Airport (T2). You can check the exact pin on the map section below and open directions directly in Google Maps.',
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
        email: 'support@speedxpress.in',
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
            opens: '09:30',
            closes: '20:30',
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
        <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white pb-14 pt-12 sm:pb-20 sm:pt-20">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 right-0 h-[420px] w-[420px] rounded-full bg-cyanbrand-400/15 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 top-40 h-[340px] w-[340px] rounded-full bg-brand-400/10 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-7">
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

              {/* Right Live Ops Card */}
              <div className="lg:col-span-5">
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-6 text-white shadow-2xl sm:p-8">
                  <div className="mb-6 flex items-center justify-between">
                    <BrandLogo variant="dark" layout="horizontal" height={28} />
                    <span className="rounded-full bg-cyanbrand-400/20 px-3 py-1 text-[11px] font-semibold text-cyanbrand-400">
                      LIVE DISPATCH
                    </span>
                  </div>

                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                      <div className="flex items-center justify-between text-xs text-brand-200">
                        <span className="font-mono">AWB • SXA904821736</span>
                        <span className="font-semibold text-cyanbrand-400">In Transit</span>
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold">Mumbai → New Delhi</p>
                          <p className="text-xs text-brand-200/80">SpeedX Air Priority • 0.5 kg</p>
                        </div>
                        <span className="rounded-xl bg-brand-600/40 px-2.5 py-1 text-xs font-bold">
                          ₹118
                        </span>
                      </div>
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                        <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-brand-400 to-cyanbrand-400" />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-[11px] uppercase tracking-wider text-brand-200">
                          First-Attempt Rate
                        </p>
                        <p className="mt-1 text-2xl font-bold">96.8%</p>
                        <p className="mt-0.5 text-[11px] text-emerald-300">Active NDR desk</p>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <p className="text-[11px] uppercase tracking-wider text-brand-200">
                          Metro Transit
                        </p>
                        <p className="mt-1 text-2xl font-bold">1–2d</p>
                        <p className="mt-0.5 text-[11px] text-cyanbrand-400">By air cargo</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-2xl border border-cyanbrand-400/25 bg-cyanbrand-500/10 px-4 py-3 text-xs">
                      <span className="flex items-center gap-2 font-medium text-cyanbrand-400">
                        <MapPin className="h-4 w-4" /> Mumbai Airport T2 Corridor
                      </span>
                      <a
                        href="#dispatch-hub"
                        className="font-bold text-white underline underline-offset-2"
                      >
                        View Map
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Courier Network Strip */}
            <div className="mt-14 rounded-2xl border border-brand-100 bg-brand-50/60 px-6 py-5">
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

        {/* Quick Rate Check */}
        <section id="rate-check" className="scroll-mt-20 bg-white py-14 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
                Shipping Cost Check
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-950">
                Estimate parcel charges before booking
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                Enter pickup and destination pincodes to compare Air and Surface pricing including
                18% GST. Default pickup starts from Saki Naka, Mumbai (400072).
              </p>
            </div>
            <QuickRateEstimator />
          </div>
        </section>

        {/* Services */}
        <section id="services" className="scroll-mt-20 bg-brand-50/50 py-16 sm:py-24">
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
        <section id="transit-times" className="scroll-mt-20 bg-white py-16 sm:py-20">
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

        {/* Who Ships With Us */}
        <section className="bg-brand-50/50 py-16 sm:py-20">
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

        {/* FAQs */}
        <section id="faq" className="scroll-mt-20 bg-white py-16 sm:py-20">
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
        <section id="dispatch-hub" className="scroll-mt-20 bg-brand-50/60 py-16 sm:py-20">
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
                          <p>Monday – Saturday, 9:30 AM to 8:30 PM IST</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
                        <div>
                          <p className="font-bold text-brand-950">Online Support</p>
                          <p>support@speedxpress.in</p>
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
        <section className="px-4 py-16 sm:px-6 lg:px-8">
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

      {/* Rich Footer */}
      <footer className="bg-brand-950 text-brand-100">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-4">
              <BrandLogo variant="dark" layout="horizontal" height={32} />
              <p className="text-xs leading-relaxed text-brand-200/90">
                Domestic parcel booking, COD remittance tracking, and multi-carrier dispatch
                software operating from Saki Naka, Andheri East, Mumbai.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Shipping</h3>
              <ul className="mt-3 space-y-2 text-xs text-brand-200">
                <li><a href="#services" className="hover:text-white">Air Express</a></li>
                <li><a href="#services" className="hover:text-white">Surface Cargo</a></li>
                <li><a href="#services" className="hover:text-white">Cash on Delivery</a></li>
                <li><a href="#transit-times" className="hover:text-white">Transit Timelines</a></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Tools</h3>
              <ul className="mt-3 space-y-2 text-xs text-brand-200">
                <li><Link href="/track" className="hover:text-white">Track Parcel (AWB)</Link></li>
                <li><a href="#rate-check" className="hover:text-white">Rate Calculator</a></li>
                <li><Link href="/login" className="hover:text-white">Seller Login</Link></li>
                <li><Link href="/register" className="hover:text-white">Create Business Account</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">Dispatch Hub</h3>
              <ul className="mt-3 space-y-2 text-xs text-brand-200">
                <li>Saki Naka, Andheri East</li>
                <li>Mumbai, Maharashtra 400072</li>
                <li>Mon–Sat: 9:30 AM – 8:30 PM</li>
                <li>
                  <a
                    href={MAP_DIRECTIONS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-cyanbrand-400 underline underline-offset-2 hover:text-white"
                  >
                    Open in Google Maps
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-brand-300 sm:flex-row">
            <span>© {new Date().getFullYear()} Speed Express (speedxpress.in). All rights reserved.</span>
            <span>support@speedxpress.in</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
