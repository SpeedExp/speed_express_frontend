'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Globe2,
  Layers,
  Menu,
  Package,
  Search,
  ShieldCheck,
  Truck,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';

const FEATURES = [
  {
    icon: Zap,
    title: 'Multi-Courier Rate Engine',
    desc: 'Compare SpeedX Air, Surface, Delhivery, Blue Dart & Xpressbees rates side-by-side with Redis-cached instant quotes.',
  },
  {
    icon: Package,
    title: 'Smart Order & Bulk Dispatch',
    desc: 'Create manual orders, upload CSV batches, auto-calculate volumetric weights, and generate AWBs & thermal labels in seconds.',
  },
  {
    icon: ShieldCheck,
    title: 'Enterprise Multi-Tenant Security',
    desc: 'Strict server-side organization isolation, Argon2id hashing, opaque DB-backed sessions, OTP login, and full RBAC.',
  },
  {
    icon: Wallet,
    title: 'Immutable Wallet & COD Ledger',
    desc: 'Double-entry style transaction ledger with idempotency keys, automated refunds, COD remittance tracking, and GST invoices.',
  },
  {
    icon: Truck,
    title: 'Live Tracking & NDR Automation',
    desc: 'State-machine enforced delivery lifecycle, signed webhooks, automated NDR cases, reattempt scheduling & RTO controls.',
  },
  {
    icon: BarChart3,
    title: 'Real-Time Analytics & Admin',
    desc: 'Track delivery success rates, daily shipment volume, courier SLA comparisons, and platform-wide Super Admin telemetry.',
  },
];

const STATS = [
  { value: '28,000+', label: 'Serviceable Pincodes' },
  { value: '99.2%', label: 'API Uptime Target' },
  { value: '5+', label: 'Courier Adapters' },
  { value: '<50ms', label: 'Cached Rate Quotes' },
];

export default function LandingPage() {
  const router = useRouter();
  const [awb, setAwb] = useState('');
  const [mobileMenu, setMobileMenu] = useState(false);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = awb.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/track?awb=${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-brand-100/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center">
            <BrandLogo variant="light" layout="horizontal" height={34} />
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="transition-colors hover:text-brand-600">
              Platform
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-brand-600">
              How It Works
            </a>
            <Link href="/track" className="transition-colors hover:text-brand-600">
              Track Parcel
            </Link>
            <Link href="/login" className="text-brand-700 transition-colors hover:text-brand-900">
              Sign In
            </Link>
            <Link href="/register" className="btn-primary py-2">
              Start Shipping Free
              <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>

          <button
            type="button"
            className="rounded-lg p-2 text-slate-700 hover:bg-brand-50 md:hidden"
            onClick={() => setMobileMenu((v) => !v)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <div className="border-t border-brand-100 bg-white px-4 py-4 shadow-lg md:hidden">
            <div className="flex flex-col gap-3">
              <a
                href="#features"
                onClick={() => setMobileMenu(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50"
              >
                Platform
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenu(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50"
              >
                How It Works
              </a>
              <Link
                href="/track"
                onClick={() => setMobileMenu(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50"
              >
                Track Parcel
              </Link>
              <hr className="border-slate-100" />
              <Link href="/login" className="btn-secondary w-full justify-center">
                Sign In
              </Link>
              <Link href="/register" className="btn-primary w-full justify-center">
                Start Shipping Free
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section (crisp white + Speed Express blue accents) */}
      <section className="relative overflow-hidden bg-gradient-to-b from-brand-50 via-white to-white pb-16 pt-12 sm:pb-24 sm:pt-20">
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
                Multi-Tenant Logistics SaaS • Built for Scale
              </div>
              <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-brand-950 sm:text-5xl lg:text-[56px]">
                Ship faster across India with{' '}
                <span className="bg-gradient-to-r from-brand-600 to-cyanbrand-500 bg-clip-text text-transparent">
                  Speed Express
                </span>
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Your all-in-one courier management platform. Compare carrier rates instantly, book
                AWBs with automated labels, manage NDR &amp; RTO workflows, and reconcile wallets
                from a secure, mobile-responsive workspace.
              </p>

              {/* Inline AWB Tracker */}
              <form
                onSubmit={handleTrack}
                className="mt-8 flex flex-col gap-3 rounded-2xl border border-brand-200 bg-white p-2.5 shadow-card sm:max-w-xl sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-2.5 px-2.5">
                  <Search className="h-5 w-5 shrink-0 text-brand-500" />
                  <input
                    type="text"
                    value={awb}
                    onChange={(e) => setAwb(e.target.value)}
                    placeholder="Enter AWB number (e.g. SXA904821736)"
                    className="w-full bg-transparent py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button type="submit" className="btn-primary shrink-0 px-6 py-3">
                  Track Parcel
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-600" /> No setup fees
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-600" /> Instant workspace creation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-brand-600" /> Demo AWB:{' '}
                  <button
                    type="button"
                    onClick={() => router.push('/track?awb=SXA904821736')}
                    className="font-semibold text-brand-600 underline decoration-brand-300 underline-offset-2 hover:text-brand-800"
                  >
                    SXA904821736
                  </button>
                </span>
              </div>
            </div>

            {/* Right Showcase Card */}
            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 p-6 text-white shadow-2xl sm:p-8">
                <div className="mb-6 flex items-center justify-between">
                  <BrandLogo variant="dark" layout="horizontal" height={28} />
                  <span className="rounded-full bg-cyanbrand-400/20 px-3 py-1 text-[11px] font-semibold text-cyanbrand-400">
                    LIVE OPS
                  </span>
                </div>

                <div className="space-y-4">
                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
                    <div className="flex items-center justify-between text-xs text-brand-200">
                      <span>AWB • SXA904821736</span>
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
                        Delivery Rate
                      </p>
                      <p className="mt-1 text-2xl font-bold">96.8%</p>
                      <p className="mt-0.5 text-[11px] text-emerald-300">+2.4% this week</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <p className="text-[11px] uppercase tracking-wider text-brand-200">
                        Avg Transit
                      </p>
                      <p className="mt-1 text-2xl font-bold">2.3d</p>
                      <p className="mt-0.5 text-[11px] text-cyanbrand-400">Metro Express</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-2xl border border-cyanbrand-400/25 bg-cyanbrand-500/10 px-4 py-3 text-xs">
                    <span className="flex items-center gap-2 font-medium text-cyanbrand-400">
                      <Layers className="h-4 w-4" /> Redis + BullMQ Queue Ready
                    </span>
                    <span className="font-bold text-white">Active</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Stats Strip */}
          <div className="mt-14 grid grid-cols-2 gap-4 rounded-2xl border border-brand-100 bg-brand-50/60 p-6 sm:grid-cols-4 sm:gap-8">
            {STATS.map((s) => (
              <div key={s.label} className="text-center">
                <p className="text-2xl font-extrabold text-brand-900 sm:text-3xl">{s.value}</p>
                <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-600">
              Platform Capabilities
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-brand-950 sm:text-4xl">
              Everything modern shipping teams need
            </h2>
            <p className="mt-3 text-slate-600">
              Engineered with modular architecture, strict tenant isolation, and real-time visibility
              from warehouse pickup to doorstep delivery.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="surface-card group p-6 transition-all duration-200 hover:-translate-y-1 hover:border-brand-200 hover:shadow-card"
                >
                  <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 transition-colors group-hover:bg-brand-600 group-hover:text-white">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-brand-950">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section id="how-it-works" className="bg-brand-50/50 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold text-brand-950">Start shipping in 3 steps</h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: Globe2,
                title: 'Create Business Workspace',
                desc: 'Register your organization in seconds with isolated team roles, warehouses, and secure opaque sessions.',
              },
              {
                step: '02',
                icon: Clock,
                title: 'Compare Rates & Book AWB',
                desc: 'Enter shipment details or upload CSV orders, compare Air vs Surface rates, and generate AWBs instantly.',
              },
              {
                step: '03',
                icon: Truck,
                title: 'Track, Deliver & Reconcile',
                desc: 'Monitor every scan live, resolve NDR exceptions in one click, and track COD payouts in your ledger.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="surface-card p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-3xl font-black text-brand-100">{item.step}</span>
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-brand-950">{item.title}</h3>
                  <p className="mt-2 text-sm text-slate-600">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Blue CTA Banner */}
      <section className="px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl overflow-hidden rounded-3xl bg-gradient-to-r from-brand-950 via-brand-800 to-brand-600 px-6 py-12 text-center text-white shadow-2xl sm:px-12 sm:py-16">
          <h2 className="text-2xl font-extrabold sm:text-4xl">
            Ready to power your logistics with Speed Express?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-brand-100 sm:text-base">
            Launch your seller panel, invite your operations team, and ship your first parcel in
            minutes.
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
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-7 py-3 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20 sm:w-auto"
            >
              Open Seller Dashboard
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-brand-950 text-brand-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 sm:flex-row sm:px-6 lg:px-8">
          <BrandLogo variant="dark" layout="horizontal" height={32} />
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs text-brand-200">
            <Link href="/track" className="hover:text-white">
              Track Shipment
            </Link>
            <Link href="/login" className="hover:text-white">
              Seller Login
            </Link>
            <Link href="/register" className="hover:text-white">
              Register Business
            </Link>
            <span>© {new Date().getFullYear()} Speed Express (speedxpress.in)</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
