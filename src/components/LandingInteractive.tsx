'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Calculator,
  ChevronDown,
  Menu,
  Plane,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

export function LandingNavbar() {
  const [mobileMenu, setMobileMenu] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-brand-100/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center" aria-label="Speed Express Home">
          <BrandLogo variant="light" layout="horizontal" height={34} />
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex"
        >
          <a href="#services" className="transition-colors hover:text-brand-600">
            Services
          </a>
          <a href="#rate-check" className="transition-colors hover:text-brand-600">
            Rate Check
          </a>
          <a href="#transit-times" className="transition-colors hover:text-brand-600">
            Transit Times
          </a>
          <a href="#faq" className="transition-colors hover:text-brand-600">
            FAQs
          </a>
          <a href="#dispatch-hub" className="transition-colors hover:text-brand-600">
            Hub Location
          </a>
          <Link href="/track" className="transition-colors hover:text-brand-600">
            Track
          </Link>
          <Link href="/login" className="font-semibold text-brand-700 hover:text-brand-900">
            Sign In
          </Link>
          <Link href="/register" className="btn-primary py-2">
            Start Shipping
            <ArrowRight className="h-4 w-4" />
          </Link>
        </nav>

        <button
          type="button"
          className="rounded-lg p-2 text-slate-700 hover:bg-brand-50 md:hidden"
          onClick={() => setMobileMenu((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenu}
        >
          {mobileMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileMenu && (
        <nav
          aria-label="Mobile Navigation"
          className="border-t border-brand-100 bg-white px-4 py-4 shadow-lg md:hidden"
        >
          <div className="flex flex-col gap-2">
            {[
              { href: '#services', label: 'Courier Services' },
              { href: '#rate-check', label: 'Quick Rate Check' },
              { href: '#transit-times', label: 'Transit Times' },
              { href: '#faq', label: 'FAQs' },
              { href: '#dispatch-hub', label: 'Dispatch Hub & Map' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenu(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50"
              >
                {item.label}
              </a>
            ))}
            <Link
              href="/track"
              onClick={() => setMobileMenu(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50"
            >
              Track Parcel
            </Link>
            <hr className="my-1 border-slate-100" />
            <Link href="/login" className="btn-secondary w-full justify-center">
              Sign In
            </Link>
            <Link href="/register" className="btn-primary w-full justify-center">
              Start Shipping
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

export function HeroTrackForm() {
  const router = useRouter();
  const [awb, setAwb] = useState('');

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = awb.trim().toUpperCase();
    if (!cleaned) return;
    router.push(`/track?awb=${encodeURIComponent(cleaned)}`);
  };

  return (
    <>
      <form
        onSubmit={handleTrack}
        className="mt-8 flex flex-col gap-3 rounded-2xl border border-brand-200 bg-white p-2.5 shadow-card sm:max-w-xl sm:flex-row sm:items-center"
        role="search"
        aria-label="Track shipment by AWB number"
      >
        <div className="flex flex-1 items-center gap-2.5 px-2.5">
          <Search className="h-5 w-5 shrink-0 text-brand-500" aria-hidden="true" />
          <input
            type="text"
            name="awb"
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
      <p className="mt-3 text-xs text-slate-500">
        Want to test live tracking? Try sample AWB:{' '}
        <button
          type="button"
          onClick={() => router.push('/track?awb=SXA904821736')}
          className="font-mono font-semibold text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-900"
        >
          SXA904821736
        </button>
      </p>
    </>
  );
}

interface QuickEstimate {
  serviceName: string;
  mode: 'air' | 'surface';
  estimatedDays: number;
  totalCharge: number;
}

export function QuickRateEstimator() {
  const [pickup, setPickup] = useState('400072');
  const [delivery, setDelivery] = useState('110001');
  const [weightKg, setWeightKg] = useState('0.5');
  const [paymentMode, setPaymentMode] = useState<'prepaid' | 'cod'>('prepaid');
  const [loading, setLoading] = useState(false);
  const [quotes, setQuotes] = useState<QuickEstimate[] | null>(null);
  const [note, setNote] = useState('');

  const estimateLocally = (from: string, to: string, grams: number, mode: 'prepaid' | 'cod') => {
    const sameZone = from[0] === to[0];
    const mult = from.slice(0, 3) === to.slice(0, 3) ? 0.85 : sameZone ? 1 : 1.18;
    const extraSlabs = Math.max(0, Math.ceil(grams / 500) - 1);
    const codFee = mode === 'cod' ? 30 : 0;
    const surface = Math.round(((42 + extraSlabs * 22) * mult + codFee) * 1.18);
    const air = Math.round(((68 + extraSlabs * 36) * mult + codFee) * 1.18);
    return [
      { serviceName: 'SpeedX Smart Surface', mode: 'surface' as const, estimatedDays: sameZone ? 3 : 4, totalCharge: surface },
      { serviceName: 'SpeedX Air Priority', mode: 'air' as const, estimatedDays: sameZone ? 1 : 2, totalCharge: air },
    ];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pickup) || !/^\d{6}$/.test(delivery)) {
      setNote('Enter valid 6-digit Indian pincodes for both pickup and delivery.');
      return;
    }
    setLoading(true);
    setNote('');
    const weightGrams = Math.max(50, Math.round(Number(weightKg) * 1000));
    try {
      const res = await api.post<{ rates: QuickEstimate[] }>('/couriers/rates', {
        pickupPincode: pickup,
        deliveryPincode: delivery,
        weightGrams,
        lengthCm: 20,
        breadthCm: 15,
        heightCm: 8,
        paymentMode,
        declaredValue: 1000,
      });
      setQuotes(res.data.rates.slice(0, 4));
      setNote('Estimated charges include 18% GST. Final billed weight uses the higher of actual or volumetric weight.');
    } catch {
      setQuotes(estimateLocally(pickup, delivery, weightGrams, paymentMode));
      setNote('Showing indicative slab estimate. Sign in for live carrier comparisons from your warehouse.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="surface-card p-5 sm:p-8">
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="est-pickup" className="label-text">
            Pickup Pincode
          </label>
          <input
            id="est-pickup"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={pickup}
            onChange={(e) => setPickup(e.target.value.replace(/\D/g, ''))}
            className="input-field font-mono"
            placeholder="400072"
            required
          />
        </div>
        <div>
          <label htmlFor="est-delivery" className="label-text">
            Delivery Pincode
          </label>
          <input
            id="est-delivery"
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={delivery}
            onChange={(e) => setDelivery(e.target.value.replace(/\D/g, ''))}
            className="input-field font-mono"
            placeholder="110001"
            required
          />
        </div>
        <div>
          <label htmlFor="est-weight" className="label-text">
            Weight (kg)
          </label>
          <input
            id="est-weight"
            type="number"
            step="0.1"
            min="0.1"
            max="50"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            className="input-field"
            required
          />
        </div>
        <div>
          <label htmlFor="est-mode" className="label-text">
            Payment Type
          </label>
          <select
            id="est-mode"
            value={paymentMode}
            onChange={(e) => setPaymentMode(e.target.value as 'prepaid' | 'cod')}
            className="input-field"
          >
            <option value="prepaid">Prepaid</option>
            <option value="cod">Cash on Delivery</option>
          </select>
        </div>
        <div className="flex items-end">
          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            <Calculator className="h-4 w-4" />
            {loading ? 'Checking…' : 'Check Rates'}
          </button>
        </div>
      </form>

      {quotes && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {quotes.map((q) => (
            <div
              key={q.serviceName}
              className="flex items-center justify-between rounded-xl border border-brand-100 bg-brand-50/40 px-4 py-3.5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                  {q.mode === 'air' ? <Plane className="h-5 w-5" /> : <Truck className="h-5 w-5" />}
                </div>
                <div>
                  <p className="text-sm font-bold text-brand-950">{q.serviceName}</p>
                  <p className="text-xs text-slate-600">
                    Approx. {q.estimatedDays} {q.estimatedDays === 1 ? 'day' : 'days'} •{' '}
                    {q.mode.toUpperCase()}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold text-brand-900">
                  {formatCurrency(q.totalCharge)}
                </p>
                <p className="text-[10px] text-slate-500">incl. GST</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {note && <p className="mt-3 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

export function FaqAccordion({ items }: { items: Array<{ question: string; answer: string }> }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div key={item.question} className="surface-card overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-sm font-bold text-brand-950 sm:text-base">{item.question}</span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-brand-600 transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-slate-100 px-5 pb-5 pt-3 text-sm leading-relaxed text-slate-600">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
