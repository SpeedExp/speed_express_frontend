import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Calculator, Package, Scale } from 'lucide-react';
import { LandingNavbar, QuickRateEstimator } from '@/components/LandingInteractive';
import { LandingFooter } from '@/components/LandingFooter';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://speedxpress.in';

export const metadata: Metadata = {
  title: 'Shipping Rate Calculator — Check Courier Charges',
  description:
    'Calculate domestic courier charges from Mumbai with actual and volumetric weight (L × B × H / 5000). Compare By Road, By Air, and Premium rates including COD and 18% GST.',
  alternates: { canonical: '/rates' },
  openGraph: {
    title: 'Shipping Rate Calculator | Speed Express',
    description:
      'Compare By Road, By Air, and Premium domestic shipping charges instantly with volumetric weight and 18% GST included.',
    url: `${SITE_URL}/rates`,
    images: [{ url: '/brand/icon-512.png', width: 512, height: 512, alt: 'Speed Express' }],
  },
};

export default function PublicRatesPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Rate Calculator', item: `${SITE_URL}/rates` },
        ],
      },
      {
        '@type': 'WebPage',
        name: 'Speed Express Shipping Rate Calculator',
        url: `${SITE_URL}/rates`,
        description:
          'Check domestic courier charges across India by pincode, weight, box dimensions, and service mode.',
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
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="mb-4 text-xs text-slate-500">
              <Link href="/" className="hover:text-brand-700">Home</Link>
              <span className="mx-2">/</span>
              <span className="font-semibold text-brand-900">Rate Calculator</span>
            </nav>

            <div className="mb-8 max-w-3xl">
              <span className="inline-flex rounded-full border border-brand-200 bg-white px-3 py-1 text-xs font-bold uppercase tracking-widest text-brand-600">
                Shipping Cost Check
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-brand-950 sm:text-5xl">
                Estimate domestic courier charges before you dispatch
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600">
                Compare <strong>By Road</strong>, <strong>By Air</strong>, and{' '}
                <strong>Premium</strong> rates by pickup pincode, delivery pincode, parcel weight,
                and box dimensions (Length × Breadth × Height). All estimates include 18% GST.
              </p>
            </div>

            <QuickRateEstimator variant="default" />
          </div>
        </section>

        {/* Practical Weight Guide */}
        <section className="bg-brand-50/50 py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <h2 className="text-2xl font-extrabold text-brand-950 sm:text-3xl">
                How final courier billing is calculated
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <article className="surface-card p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <Scale className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-brand-950">Actual vs Volumetric Weight</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  We compare scale weight against volumetric weight{' '}
                  <strong className="font-mono text-brand-900">(L × B × H) / 5000</strong> and bill
                  whichever number is higher.
                </p>
              </article>

              <article className="surface-card p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <Package className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-brand-950">500 g Slab Rounding</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Domestic courier charges round up to the next 0.5 kg slab. Example: a 600 g box
                  is billed at the 1.0 kg slab.
                </p>
              </article>

              <article className="surface-card p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <Calculator className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-bold text-brand-950">Example Box Check</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  A light carton weighing 0.5 kg with size <strong>30 × 20 × 15 cm</strong> has a
                  volumetric weight of <strong>1.8 kg</strong>, so it is billed at{' '}
                  <strong>2.0 kg</strong>.
                </p>
              </article>
            </div>

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-200 bg-white p-6">
              <div>
                <h3 className="text-lg font-bold text-brand-950">
                  Ready to book at business rates?
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Create a free workspace to compare live carrier options, print 4×6 labels, and
                  track COD settlements.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/register" className="btn-primary">
                  Create Free Account <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/contact" className="btn-secondary">
                  Ask Counter Team
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <LandingFooter />
    </div>
  );
}
