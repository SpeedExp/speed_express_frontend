'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Package,
  Search,
  Truck,
  AlertCircle,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { StatusBadge } from '@/components/StatusBadge';
import { api } from '@/lib/api';
import { formatDate, formatDateTime } from '@/lib/utils';

interface TrackingResult {
  awb: string;
  orderNumber: string;
  courierName: string;
  serviceName: string;
  status: string;
  paymentMode: string;
  currentLocation: string;
  origin: { city: string; state: string };
  destination: { city: string; state: string; pincode: string };
  estimatedDeliveryDate?: string;
  deliveredAt?: string;
  events: Array<{
    status: string;
    title: string;
    description: string;
    location: string;
    eventTime: string;
  }>;
}

const PROGRESS_STEPS = [
  { key: 'booked', label: 'Booked' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

function getStepIndex(status: string): number {
  const map: Record<string, number> = {
    booked: 0,
    pickup_scheduled: 0,
    picked_up: 1,
    in_transit: 2,
    ndr: 2,
    out_for_delivery: 3,
    delivered: 4,
  };
  return map[status] ?? 0;
}

function TrackingContent() {
  const searchParams = useSearchParams();
  const initialAwb = searchParams.get('awb') || '';
  const [awbInput, setAwbInput] = useState(initialAwb);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [data, setData] = useState<TrackingResult | null>(null);

  const lookup = async (awbValue: string) => {
    const clean = awbValue.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get<TrackingResult>(`/tracking/${encodeURIComponent(clean)}`);
      setData(res.data);
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : 'Unable to find shipment with that AWB.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialAwb) {
      lookup(initialAwb);
    }
  }, [initialAwb]);

  const activeIdx = data ? getStepIndex(data.status) : -1;

  return (
    <div className="min-h-screen bg-[#f5f9ff]">
      <header className="border-b border-brand-100 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <BrandLogo variant="light" height={32} />
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/" className="btn-ghost hidden sm:inline-flex">
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
            <Link href="/login" className="btn-primary py-2 text-xs sm:text-sm">
              Seller Login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="rounded-3xl bg-gradient-to-br from-brand-950 via-brand-800 to-brand-600 p-6 text-white shadow-card sm:p-10">
          <h1 className="text-2xl font-extrabold sm:text-3xl">Track Your Shipment</h1>
          <p className="mt-1.5 text-sm text-brand-100">
            Real-time milestone updates across all Speed Express courier partners.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookup(awbInput);
            }}
            className="mt-6 flex flex-col gap-3 rounded-2xl bg-white p-2 sm:flex-row"
          >
            <div className="flex flex-1 items-center gap-2.5 px-3">
              <Search className="h-5 w-5 text-brand-500" />
              <input
                type="text"
                value={awbInput}
                onChange={(e) => setAwbInput(e.target.value)}
                placeholder="Enter AWB (e.g. SXA904821736)"
                className="w-full py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary px-6 py-2.5">
              {loading ? 'Searching…' : 'Track Now'}
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-brand-100">
            <span>Try sample AWBs:</span>
            {['SXA904821736', 'SXS904821737', 'BDX904821738', 'DLV904821739'].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setAwbInput(sample);
                  lookup(sample);
                }}
                className="rounded-lg bg-white/15 px-2.5 py-1 font-mono font-semibold text-white transition hover:bg-white/25"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-6 flex items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {data && (
          <div className="mt-6 space-y-6">
            <div className="surface-card p-6">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Air Waybill Number
                  </p>
                  <h2 className="mt-0.5 font-mono text-2xl font-extrabold text-brand-950">
                    {data.awb}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {data.serviceName} • Order <span className="font-semibold">{data.orderNumber}</span>
                  </p>
                </div>
                <div className="flex flex-col items-start gap-2 sm:items-end">
                  <StatusBadge status={data.status} className="px-3.5 py-1 text-sm" />
                  <p className="text-xs text-slate-500">
                    {data.deliveredAt
                      ? `Delivered on ${formatDate(data.deliveredAt)}`
                      : `Estimated Delivery: ${formatDate(data.estimatedDeliveryDate)}`}
                  </p>
                </div>
              </div>

              {/* Route */}
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl bg-brand-50/70 p-3.5">
                  <p className="text-[11px] font-semibold uppercase text-brand-700">Origin</p>
                  <p className="mt-0.5 text-sm font-bold text-brand-950">
                    {data.origin.city}, {data.origin.state}
                  </p>
                </div>
                <div className="rounded-xl bg-brand-50/70 p-3.5">
                  <p className="text-[11px] font-semibold uppercase text-brand-700">Current Hub</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-brand-950">
                    <MapPin className="h-4 w-4 text-brand-600" />
                    {data.currentLocation || 'Processing Center'}
                  </p>
                </div>
                <div className="rounded-xl bg-brand-50/70 p-3.5">
                  <p className="text-[11px] font-semibold uppercase text-brand-700">Destination</p>
                  <p className="mt-0.5 text-sm font-bold text-brand-950">
                    {data.destination.city} ({data.destination.pincode})
                  </p>
                </div>
              </div>

              {/* Progress stepper */}
              <div className="mt-7 overflow-x-auto pb-2">
                <div className="flex min-w-[460px] items-center justify-between">
                  {PROGRESS_STEPS.map((step, i) => {
                    const done = i <= activeIdx;
                    return (
                      <React.Fragment key={step.key}>
                        <div className="flex flex-col items-center gap-2">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-full border-2 transition ${
                              done
                                ? 'border-brand-600 bg-brand-600 text-white'
                                : 'border-slate-200 bg-white text-slate-400'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : (
                              <Package className="h-4 w-4" />
                            )}
                          </div>
                          <span
                            className={`text-xs font-semibold ${
                              done ? 'text-brand-900' : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                        {i < PROGRESS_STEPS.length - 1 && (
                          <div
                            className={`mb-6 h-1 flex-1 rounded-full ${
                              i < activeIdx ? 'bg-brand-600' : 'bg-slate-200'
                            }`}
                          />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Scan Timeline */}
            <div className="surface-card p-6">
              <h3 className="mb-5 flex items-center gap-2 text-lg font-bold text-brand-950">
                <Truck className="h-5 w-5 text-brand-600" />
                Shipment History
              </h3>
              <ol className="relative space-y-5 border-l-2 border-brand-100 pl-6">
                {data.events.map((evt, idx) => (
                  <li key={`${evt.eventTime}-${idx}`} className="relative">
                    <span
                      className={`absolute -left-[31px] top-1 h-3.5 w-3.5 rounded-full border-2 border-white ${
                        idx === 0 ? 'bg-brand-600 ring-4 ring-brand-100' : 'bg-brand-300'
                      }`}
                    />
                    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                      <p className="text-sm font-bold text-brand-950">{evt.title}</p>
                      <span className="text-xs font-medium text-slate-500">
                        {formatDateTime(evt.eventTime)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">{evt.description}</p>
                    {evt.location && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-brand-700">
                        <MapPin className="h-3.5 w-3.5" />
                        {evt.location}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading…</div>}>
      <TrackingContent />
    </Suspense>
  );
}
