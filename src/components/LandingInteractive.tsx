'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeftRight,
  ArrowRight,
  Box,
  Calculator,
  ChevronDown,
  Crown,
  FileText,
  Loader2,
  MapPin,
  Menu,
  Plane,
  Search,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { CustomSelect } from '@/components/CustomSelect';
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
          <Link href="/services" className="whitespace-nowrap transition-colors hover:text-brand-600">
            Services
          </Link>
          <Link href="/rates" className="whitespace-nowrap transition-colors hover:text-brand-600">
            Rate Check
          </Link>
          <Link href="/track" className="whitespace-nowrap transition-colors hover:text-brand-600">
            Track
          </Link>
          <Link href="/contact" className="whitespace-nowrap transition-colors hover:text-brand-600">
            Contact
          </Link>
          <Link href="/login" className="whitespace-nowrap font-semibold text-brand-700 hover:text-brand-900">
            Sign In
          </Link>
          <Link href="/register" className="btn-primary whitespace-nowrap py-2">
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
              { href: '/services', label: 'Courier Services' },
              { href: '/rates', label: 'Rate Calculator' },
              { href: '/track', label: 'Track Parcel' },
              { href: '/contact', label: 'Contact & Hub' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenu(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50"
              >
                {item.label}
              </Link>
            ))}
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

type CourierCategory = 'by_road' | 'by_air' | 'premium';
type ShipmentKind = 'parcel' | 'document';

interface QuickEstimate {
  courierCode?: string;
  courierName?: string;
  serviceName: string;
  mode: 'air' | 'surface';
  courierCategory?: CourierCategory;
  estimatedDays: number;
  chargedWeightGrams?: number;
  baseCharge?: number;
  codCharge?: number;
  gstAmount?: number;
  totalCharge: number;
  rating?: number;
  serviceable?: boolean;
  features?: string[];
}

interface ServiceabilityInfo {
  serviceable: boolean;
  codAvailable: boolean;
  zone: 'intra_city' | 'regional' | 'metro' | 'national' | 'special';
  estimatedDays: number;
}

interface QuickRateEstimatorProps {
  variant?: 'default' | 'hero';
}

const WEIGHT_PRESETS = ['0.5', '1', '2', '5'];

const ZONE_LABELS: Record<ServiceabilityInfo['zone'], string> = {
  intra_city: 'Intra-City',
  regional: 'Regional',
  metro: 'Metro-to-Metro',
  national: 'National',
  special: 'Special Zone',
};

const CATEGORY_OPTIONS: Array<{
  value: CourierCategory;
  label: string;
  hint: string;
  icon: typeof Truck;
}> = [
  {
    value: 'by_road',
    label: 'By Road',
    hint: 'Economical surface delivery',
    icon: Truck,
  },
  {
    value: 'by_air',
    label: 'By Air',
    hint: 'Fast metro air cargo',
    icon: Plane,
  },
  {
    value: 'premium',
    label: 'Premium',
    hint: 'Priority express delivery',
    icon: Crown,
  },
];

function inferCategory(q: QuickEstimate): CourierCategory {
  if (q.courierCategory === 'by_road' || q.courierCategory === 'by_air' || q.courierCategory === 'premium') {
    return q.courierCategory;
  }
  if (q.courierCode === 'bluedart-air' || /blue dart|apex|premium/i.test(q.serviceName)) {
    return 'premium';
  }
  return q.mode === 'air' ? 'by_air' : 'by_road';
}

function calcWeightMetrics(actualKg: number, lCm: number, bCm: number, hCm: number) {
  const safeActualGrams = Math.max(50, Math.round((Number.isFinite(actualKg) ? actualKg : 0.5) * 1000));
  const safeL = Math.max(1, Number.isFinite(lCm) ? lCm : 1);
  const safeB = Math.max(1, Number.isFinite(bCm) ? bCm : 1);
  const safeH = Math.max(1, Number.isFinite(hCm) ? hCm : 1);
  // Standard Indian courier volumetric divisor: 5000 cm³/kg (float-drift safe)
  const volumeCm3 = safeL * safeB * safeH;
  const volumetricGrams = Math.max(1, Math.ceil((volumeCm3 * 1000) / 5000 - 1e-9));
  const rawMax = Math.max(safeActualGrams, volumetricGrams);
  const chargedGrams = Math.max(500, Math.ceil(rawMax / 500 - 1e-9) * 500);
  return {
    actualKg: safeActualGrams / 1000,
    volumetricKg: Math.round(volumetricGrams / 10) / 100,
    chargedKg: chargedGrams / 1000,
    chargedGrams,
    isVolumetricHigher: volumetricGrams > safeActualGrams,
  };
}

function resolveLocalZone(from: string, to: string): {
  zone: ServiceabilityInfo['zone'];
  multiplier: number;
  baseDays: number;
} {
  if (from.slice(0, 3) === to.slice(0, 3)) {
    return { zone: 'intra_city', multiplier: 0.85, baseDays: 2 };
  }
  if (from[0] === to[0]) {
    return { zone: 'regional', multiplier: 1.0, baseDays: 3 };
  }
  const metros = new Set(['1', '4', '5', '6', '7']);
  if (metros.has(from[0]) && metros.has(to[0])) {
    return { zone: 'metro', multiplier: 1.15, baseDays: 3 };
  }
  if (to.startsWith('79') || to.startsWith('19')) {
    return { zone: 'special', multiplier: 1.45, baseDays: 6 };
  }
  return { zone: 'national', multiplier: 1.25, baseDays: 4 };
}

export function QuickRateEstimator({ variant = 'default' }: QuickRateEstimatorProps) {
  const [pickup, setPickup] = useState('400072');
  const [delivery, setDelivery] = useState('110001');
  const [shipmentKind, setShipmentKind] = useState<ShipmentKind>('parcel');
  const [weightKg, setWeightKg] = useState('0.5');
  const [lengthCm, setLengthCm] = useState('20');
  const [breadthCm, setBreadthCm] = useState('15');
  const [heightCm, setHeightCm] = useState('10');
  const [category, setCategory] = useState<CourierCategory>('by_road');
  const [paymentMode, setPaymentMode] = useState<'prepaid' | 'cod'>('prepaid');
  const [expandedQuote, setExpandedQuote] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [allQuotes, setAllQuotes] = useState<QuickEstimate[] | null>(null);
  const [serviceability, setServiceability] = useState<ServiceabilityInfo | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const weightMetrics = calcWeightMetrics(
    Number(weightKg),
    Number(lengthCm),
    Number(breadthCm),
    Number(heightCm),
  );

  const handleShipmentKindChange = (kind: ShipmentKind) => {
    setShipmentKind(kind);
    if (kind === 'document') {
      setWeightKg('0.25');
      setLengthCm('30');
      setBreadthCm('23');
      setHeightCm('2');
    } else {
      setWeightKg('0.5');
      setLengthCm('20');
      setBreadthCm('15');
      setHeightCm('10');
    }
    setAllQuotes(null);
    setServiceability(null);
    setExpandedQuote(null);
    setError('');
  };

  const estimateLocally = (
    from: string,
    to: string,
    chargedGrams: number,
    mode: 'prepaid' | 'cod',
    valueInr: number,
  ): { quotes: QuickEstimate[]; serviceability: ServiceabilityInfo } => {
    const { zone, multiplier, baseDays } = resolveLocalZone(from, to);
    const extraSlabs = Math.max(0, Math.ceil(chargedGrams / 500) - 1);

    const build = (
      courierName: string,
      serviceName: string,
      modeType: 'air' | 'surface',
      courierCategory: CourierCategory,
      base500g: number,
      extra500g: number,
      markupPct: number,
      codPct: number,
      codMin: number,
      speedBonus: number,
      rating: number,
    ): QuickEstimate => {
      const baseCharge =
        Math.round((base500g + extraSlabs * extra500g) * multiplier * (1 + markupPct / 100) * 100) /
        100;
      const codCharge =
        mode === 'cod' ? Math.round(Math.max(codMin, valueInr * codPct) * 100) / 100 : 0;
      const gstAmount = Math.round((baseCharge + codCharge) * 0.18 * 100) / 100;
      const totalCharge = Math.round((baseCharge + codCharge + gstAmount) * 100) / 100;
      return {
        courierName,
        serviceName,
        mode: modeType,
        courierCategory,
        estimatedDays: Math.max(1, baseDays + speedBonus),
        chargedWeightGrams: chargedGrams,
        baseCharge,
        codCharge,
        gstAmount,
        totalCharge,
        rating,
        serviceable: mode === 'cod' ? !to.startsWith('99') : !to.startsWith('00'),
      };
    };

    return {
      serviceability: {
        serviceable: !to.startsWith('00'),
        codAvailable: !to.startsWith('99'),
        zone,
        estimatedDays: baseDays,
      },
      quotes: [
        build('Speed Express', 'SpeedX Smart Surface', 'surface', 'by_road', 42, 22, 8, 0.016, 25, 1, 4.7),
        build('Xpressbees', 'Xpressbees Standard', 'surface', 'by_road', 44, 24, 9, 0.019, 30, 2, 4.4),
        build('Speed Express', 'SpeedX Air Priority', 'air', 'by_air', 68, 36, 10, 0.018, 30, -1, 4.9),
        build('Blue Dart', 'Blue Dart Apex Air', 'air', 'premium', 89, 48, 12, 0.022, 40, -1, 4.8),
      ].sort((a, b) => a.totalCharge - b.totalCharge),
    };
  };

  const handleSwap = () => {
    setPickup(delivery);
    setDelivery(pickup);
    setAllQuotes(null);
    setServiceability(null);
    setExpandedQuote(null);
    setNote('');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pickup) || !/^\d{6}$/.test(delivery)) {
      setError('Enter valid 6-digit Indian pincodes for both pickup and delivery.');
      setNote('');
      return;
    }
    const parsedWeight = Number(weightKg);
    if (!Number.isFinite(parsedWeight) || parsedWeight < 0.05 || parsedWeight > 100) {
      setError('Enter a weight between 0.05 kg and 100 kg.');
      setNote('');
      return;
    }
    const l = Number(lengthCm);
    const b = Number(breadthCm);
    const h = Number(heightCm);
    if (
      !Number.isFinite(l) ||
      !Number.isFinite(b) ||
      !Number.isFinite(h) ||
      l < 1 ||
      b < 1 ||
      h < 1 ||
      l > 300 ||
      b > 300 ||
      h > 300
    ) {
      setError('Enter valid dimensions (Length, Breadth, Height between 1 and 300 cm).');
      setNote('');
      return;
    }
    const parsedValue = 1000;
    setLoading(true);
    setError('');
    setNote('');
    setExpandedQuote(null);
    const weightGrams = Math.max(50, Math.round(parsedWeight * 1000));
    try {
      const res = await api.post<{
        serviceability?: ServiceabilityInfo;
        rates: QuickEstimate[];
      }>('/couriers/rates', {
        pickupPincode: pickup,
        deliveryPincode: delivery,
        weightGrams,
        lengthCm: Math.round(l),
        breadthCm: Math.round(b),
        heightCm: Math.round(h),
        paymentMode,
        declaredValue: parsedValue,
      });
      setAllQuotes(res.data.rates);
      setServiceability(res.data.serviceability ?? null);
      if (res.data.serviceability && !res.data.serviceability.serviceable) {
        setError('This pincode route is currently non-serviceable.');
      } else {
        setNote('Includes 18% GST. Billed weight = higher of actual or volumetric.');
      }
    } catch {
      const fallback = estimateLocally(
        pickup,
        delivery,
        weightMetrics.chargedGrams,
        paymentMode,
        parsedValue,
      );
      setAllQuotes(fallback.quotes);
      setServiceability(fallback.serviceability);
      setNote('Indicative slab estimate (incl. 18% GST). Sign in for live carrier rates.');
    } finally {
      setLoading(false);
    }
  };

  const activeCategoryMeta =
    CATEGORY_OPTIONS.find((opt) => opt.value === category) ?? CATEGORY_OPTIONS[0];

  const quotes = allQuotes
    ? allQuotes.filter((q) => inferCategory(q) === category)
    : null;

  const cheapestByCategory = allQuotes
    ? CATEGORY_OPTIONS.map((opt) => {
        const list = allQuotes.filter((q) => inferCategory(q) === opt.value);
        const min = list.length ? Math.min(...list.map((q) => q.totalCharge)) : null;
        return { ...opt, minPrice: min };
      })
    : null;

  const cheapestPrice = quotes?.length ? Math.min(...quotes.map((q) => q.totalCharge)) : null;
  const fastestDays = quotes?.length ? Math.min(...quotes.map((q) => q.estimatedDays)) : null;

  if (variant === 'hero') {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-brand-200/80 bg-white shadow-2xl shadow-brand-900/10">
        {/* Card Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-5 py-4 text-white sm:px-6">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-cyanbrand-400/20 blur-2xl"
          />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-cyanbrand-400 ring-1 ring-white/15 backdrop-blur">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold tracking-tight sm:text-lg">
                  Shipping Cost Check
                </h2>
                <p className="text-xs text-brand-200">
                  Volumetric weight, COD &amp; GST breakdown
                </p>
              </div>
            </div>
            <span className="shrink-0 rounded-full border border-cyanbrand-400/30 bg-cyanbrand-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyanbrand-400">
              Instant
            </span>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {/* Service Category 3-Option Selector */}
            <div>
              <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  Service Mode
                </span>
                <span className="hidden text-[11px] font-medium text-brand-600 sm:inline">
                  {activeCategoryMeta.hint}
                </span>
              </div>
              <div
                className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 sm:gap-1.5"
                role="radiogroup"
                aria-label="Courier category"
              >
                {CATEGORY_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = category === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => {
                        setCategory(opt.value);
                        setExpandedQuote(null);
                      }}
                      className={`flex items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11px] font-bold transition sm:gap-1.5 sm:px-2 sm:text-xs ${
                        active
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-white/60 hover:text-brand-900'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="whitespace-nowrap">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pincodes row with Swap */}
            <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6">
              <div>
                <label
                  htmlFor="hero-est-pickup"
                  className="mb-1 flex h-4 items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600"
                >
                  <MapPin className="h-3 w-3 shrink-0 text-brand-600" /> Pickup Pincode
                </label>
                <input
                  id="hero-est-pickup"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value.replace(/\D/g, ''))}
                  className="input-field h-[40px] font-mono text-sm font-semibold tracking-wider sm:pr-5"
                  placeholder="400072"
                  required
                />
              </div>

              <button
                type="button"
                onClick={handleSwap}
                title="Swap pickup and delivery pincodes"
                aria-label="Swap pickup and delivery pincodes"
                className="hidden h-7 w-7 items-center justify-center rounded-full border border-brand-200 bg-white text-brand-700 shadow-sm transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-900 sm:absolute sm:left-1/2 sm:top-[26px] sm:z-10 sm:flex sm:-translate-x-1/2"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>

              <div>
                <label
                  htmlFor="hero-est-delivery"
                  className="mb-1 flex h-4 items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-600"
                >
                  <MapPin className="h-3 w-3 shrink-0 text-cyanbrand-500" /> Delivery Pincode
                </label>
                <input
                  id="hero-est-delivery"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={delivery}
                  onChange={(e) => setDelivery(e.target.value.replace(/\D/g, ''))}
                  className="input-field h-[40px] font-mono text-sm font-semibold tracking-wider sm:pl-5"
                  placeholder="110001"
                  required
                />
              </div>
            </div>

            {/* Shipment Type + Actual Weight */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  Shipment Type
                </span>
                <div
                  className="grid h-[40px] grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
                  role="radiogroup"
                  aria-label="Shipment type"
                >
                  {[
                    { value: 'parcel' as const, label: 'Parcel', icon: Box },
                    { value: 'document' as const, label: 'Doc', icon: FileText },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const active = shipmentKind === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => handleShipmentKindChange(opt.value)}
                        className={`flex items-center justify-center gap-1 rounded-lg px-1.5 py-1 text-xs font-bold transition ${
                          active
                            ? 'bg-white text-brand-900 shadow-sm ring-1 ring-brand-200/80'
                            : 'text-slate-600 hover:text-brand-900'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="whitespace-nowrap">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-7">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                  <label
                    htmlFor="hero-est-weight"
                    className="text-[11px] font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Weight (kg)
                  </label>
                  <div className="flex flex-wrap items-center gap-1">
                    {WEIGHT_PRESETS.map((preset) => {
                      const active = Number(weightKg) === Number(preset);
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setWeightKg(preset)}
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition ${
                            active
                              ? 'bg-brand-600 text-white'
                              : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <input
                  id="hero-est-weight"
                  type="number"
                  step="0.05"
                  min="0.05"
                  max="100"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="input-field h-[40px] py-2 font-semibold"
                  placeholder="0.5"
                  required
                />
              </div>
            </div>

            {/* Dimensions L × B × H (cm) + Live Volumetric Weight */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  Dimensions (L × B × H cm)
                </span>
                <span className="text-[10px] font-medium text-slate-500">
                  Vol. Wt = (L×B×H) / 5000
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'hero-est-len', label: 'Length', value: lengthCm, setter: setLengthCm, ph: '20' },
                  { id: 'hero-est-brd', label: 'Breadth', value: breadthCm, setter: setBreadthCm, ph: '15' },
                  { id: 'hero-est-hgt', label: 'Height', value: heightCm, setter: setHeightCm, ph: '10' },
                ].map((dim) => (
                  <div key={dim.id}>
                    <label
                      htmlFor={dim.id}
                      className="mb-0.5 block text-[10px] font-semibold text-slate-500"
                    >
                      {dim.label}
                    </label>
                    <input
                      id={dim.id}
                      type="number"
                      min="1"
                      max="300"
                      step="1"
                      value={dim.value}
                      onChange={(e) => dim.setter(e.target.value)}
                      className="input-field h-[36px] px-2.5 py-1.5 text-center font-mono text-xs font-semibold"
                      placeholder={dim.ph}
                      required
                    />
                  </div>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-200/70 pt-2 text-[11px]">
                <span className="text-slate-600">
                  Actual: <strong className="text-slate-900">{weightMetrics.actualKg} kg</strong> •
                  Vol:{' '}
                  <strong
                    className={
                      weightMetrics.isVolumetricHigher ? 'text-amber-700' : 'text-slate-900'
                    }
                  >
                    {weightMetrics.volumetricKg.toFixed(2)} kg
                  </strong>
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    weightMetrics.isVolumetricHigher
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-brand-100 text-brand-800'
                  }`}
                >
                  Billed: {weightMetrics.chargedKg} kg
                </span>
              </div>
            </div>

            {/* Payment Mode */}
            <div>
              <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                Payment Type
              </span>
              <div
                className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1"
                role="radiogroup"
                aria-label="Payment type"
              >
                {[
                  { value: 'prepaid' as const, label: 'Prepaid' },
                  { value: 'cod' as const, label: 'Cash on Delivery' },
                ].map((opt) => {
                  const active = paymentMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setPaymentMode(opt.value)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-white text-brand-900 shadow-sm ring-1 ring-brand-200/80'
                          : 'text-slate-600 hover:text-brand-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 text-sm font-bold shadow-lg shadow-brand-600/20"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Calculating Rates…
                </>
              ) : (
                <>
                  Check {activeCategoryMeta.label} Cost
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Quotes / Comparison / Helper Footer */}
          {quotes ? (
            <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4">
              {/* Zone, Billed Weight & Partner Count Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  {serviceability?.zone && (
                    <span className="rounded-full bg-brand-950 px-2.5 py-0.5 font-semibold text-white">
                      {ZONE_LABELS[serviceability.zone]}
                    </span>
                  )}
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-700">
                    Billed: {((quotes[0]?.chargedWeightGrams ?? weightMetrics.chargedGrams) / 1000)} kg
                  </span>
                  {quotes.length > 0 && (
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">
                      {quotes.length} {quotes.length === 1 ? 'partner' : 'partners'}
                    </span>
                  )}
                </div>
                {paymentMode === 'cod' && serviceability && (
                  <span
                    className={`font-semibold ${
                      serviceability.codAvailable ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {serviceability.codAvailable ? 'COD Available' : 'COD Unavailable'}
                  </span>
                )}
              </div>

              {quotes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-brand-200 bg-brand-50/40 px-4 py-3 text-center text-xs text-slate-600">
                  No active <span className="font-bold text-brand-900">{activeCategoryMeta.label}</span>{' '}
                  rates configured right now. Try switching mode above.
                </div>
              ) : (
                <>
                  <div className="light-scroll max-h-[240px] space-y-2 overflow-y-auto pr-1">
                    {quotes.map((q) => {
                      const qKey = q.courierCode || q.serviceName;
                      const cat = inferCategory(q);
                      const isCheapest = quotes.length > 1 && q.totalCharge === cheapestPrice;
                      const isFastest =
                        quotes.length > 1 && q.estimatedDays === fastestDays && !isCheapest;
                      const isOpen = expandedQuote === qKey;
                      const hasBreakup =
                        typeof q.baseCharge === 'number' && typeof q.gstAmount === 'number';
                      return (
                        <div
                          key={qKey}
                          className="overflow-hidden rounded-2xl border border-brand-100 bg-brand-50/50 transition hover:border-brand-300"
                        >
                          <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                                {cat === 'premium' ? (
                                  <Crown className="h-4 w-4" />
                                ) : cat === 'by_air' ? (
                                  <Plane className="h-4 w-4" />
                                ) : (
                                  <Truck className="h-4 w-4" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-bold leading-tight text-brand-950">
                                  {q.serviceName}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-600">
                                  <span className="whitespace-nowrap">
                                    Est. {q.estimatedDays} {q.estimatedDays === 1 ? 'day' : 'days'}
                                  </span>
                                  {typeof q.rating === 'number' && (
                                    <span className="inline-flex items-center gap-0.5 whitespace-nowrap font-semibold text-amber-600">
                                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                      {q.rating.toFixed(1)}
                                    </span>
                                  )}
                                  {isCheapest && (
                                    <span className="whitespace-nowrap rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold leading-none text-emerald-700">
                                      Best Value
                                    </span>
                                  )}
                                  {isFastest && (
                                    <span className="whitespace-nowrap rounded-full bg-cyanbrand-400/20 px-2 py-0.5 text-[10px] font-bold leading-none text-brand-700">
                                      Fastest
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="whitespace-nowrap text-base font-extrabold leading-tight text-brand-950">
                                {formatCurrency(q.totalCharge)}
                              </p>
                              {hasBreakup ? (
                                <button
                                  type="button"
                                  onClick={() => setExpandedQuote(isOpen ? null : qKey)}
                                  className="mt-0.5 inline-flex items-center gap-0.5 whitespace-nowrap text-[10px] font-semibold text-brand-700 hover:text-brand-950"
                                >
                                  Breakup
                                  <ChevronDown
                                    className={`h-3 w-3 transition-transform ${
                                      isOpen ? 'rotate-180' : ''
                                    }`}
                                  />
                                </button>
                              ) : (
                                <p className="mt-0.5 whitespace-nowrap text-[10px] text-slate-500">
                                  incl. GST
                                </p>
                              )}
                            </div>
                          </div>

                          {isOpen && hasBreakup && (
                            <div className="border-t border-brand-100/80 bg-white/80 px-3.5 py-2 text-[11px] text-slate-600">
                              <div className="flex justify-between py-0.5">
                                <span>Base Freight ({((q.chargedWeightGrams ?? weightMetrics.chargedGrams) / 1000)} kg)</span>
                                <span className="font-semibold text-slate-900">
                                  {formatCurrency(q.baseCharge ?? 0)}
                                </span>
                              </div>
                              {(q.codCharge ?? 0) > 0 && (
                                <div className="flex justify-between py-0.5">
                                  <span>COD Handling Fee</span>
                                  <span className="font-semibold text-slate-900">
                                    {formatCurrency(q.codCharge ?? 0)}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between py-0.5">
                                <span>GST (18%)</span>
                                <span className="font-semibold text-slate-900">
                                  {formatCurrency(q.gstAmount ?? 0)}
                                </span>
                              </div>
                              <div className="mt-1 flex justify-between border-t border-slate-100 pt-1 font-bold text-brand-950">
                                <span>Total Payable</span>
                                <span>{formatCurrency(q.totalCharge)}</span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  {quotes.length > 3 && (
                    <p className="text-center text-[10px] font-medium text-slate-400">
                      Scroll list to view all {quotes.length} {activeCategoryMeta.label} partners
                    </p>
                  )}
                </>
              )}

              {/* Quick Compare All 3 Modes */}
              {cheapestByCategory && (
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  {cheapestByCategory.map((item) => {
                    const active = item.value === category;
                    return (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => {
                          setCategory(item.value);
                          setExpandedQuote(null);
                        }}
                        className={`rounded-xl border px-2 py-1.5 text-center transition ${
                          active
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-brand-100 bg-white text-slate-700 hover:border-brand-300'
                        }`}
                      >
                        <p className={`text-[10px] font-semibold ${active ? 'text-brand-100' : 'text-slate-500'}`}>
                          {item.label}
                        </p>
                        <p className="text-xs font-extrabold">
                          {item.minPrice !== null ? formatCurrency(item.minPrice) : '—'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-start justify-between gap-3 pt-1">
                <p className="text-[11px] leading-snug text-slate-500">{note}</p>
                <Link
                  href="/register"
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-bold text-brand-700 hover:text-brand-900"
                >
                  Book Now <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-brand-200 bg-brand-50/40 px-3.5 py-2.5 text-[11px] text-slate-600">
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                Pickup defaults to Saki Naka, Mumbai (400072)
              </span>
              <span className="shrink-0 font-semibold text-brand-700">18% GST incl.</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="surface-card p-5 sm:p-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1"
          role="radiogroup"
          aria-label="Courier category"
        >
          {CATEGORY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = category === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setCategory(opt.value)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white/60 hover:text-brand-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>

        <div
          className="inline-flex gap-1 rounded-xl bg-slate-100 p-1"
          role="radiogroup"
          aria-label="Shipment type"
        >
          {[
            { value: 'parcel' as const, label: 'Parcel', icon: Box },
            { value: 'document' as const, label: 'Document', icon: FileText },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = shipmentKind === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => handleShipmentKindChange(opt.value)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  active ? 'bg-white text-brand-900 shadow-sm' : 'text-slate-600 hover:text-brand-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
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
              step="0.05"
              min="0.05"
              max="100"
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
            <CustomSelect<'prepaid' | 'cod'>
              id="est-mode"
              ariaLabel="Payment type"
              value={paymentMode}
              onChange={setPaymentMode}
              options={[
                { value: 'prepaid', label: 'Prepaid', dotClass: 'bg-brand-600' },
                { value: 'cod', label: 'Cash on Delivery', dotClass: 'bg-amber-500' },
              ]}
            />
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
              <Calculator className="h-4 w-4" />
              {loading ? 'Checking…' : 'Check Rates'}
            </button>
          </div>
        </div>

        <div className="grid gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
          {[
            { id: 'est-len', label: 'Length (cm)', value: lengthCm, setter: setLengthCm },
            { id: 'est-brd', label: 'Breadth (cm)', value: breadthCm, setter: setBreadthCm },
            { id: 'est-hgt', label: 'Height (cm)', value: heightCm, setter: setHeightCm },
          ].map((dim) => (
            <div key={dim.id}>
              <label htmlFor={dim.id} className="mb-1 block text-[11px] font-semibold text-slate-600">
                {dim.label}
              </label>
              <input
                id={dim.id}
                type="number"
                min="1"
                max="300"
                value={dim.value}
                onChange={(e) => dim.setter(e.target.value)}
                className="input-field py-2 font-mono text-sm"
                required
              />
            </div>
          ))}
          <div className="flex flex-col justify-center text-xs text-slate-600">
            <span>
              Vol. Wt: <strong>{weightMetrics.volumetricKg.toFixed(2)} kg</strong>
            </span>
            <span className="font-bold text-brand-800">
              Billed Wt: {weightMetrics.chargedKg} kg
            </span>
          </div>
        </div>
      </form>

      {error && (
        <p className="mt-3 text-xs font-medium text-rose-600" role="alert">
          {error}
        </p>
      )}

      {quotes && (
        <div className="light-scroll mt-6 grid max-h-[320px] gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
          {quotes.map((q) => {
            const cat = inferCategory(q);
            return (
              <div
                key={q.serviceName}
                className="flex items-center justify-between rounded-xl border border-brand-100 bg-brand-50/40 px-4 py-3.5"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                    {cat === 'premium' ? (
                      <Crown className="h-5 w-5" />
                    ) : cat === 'by_air' ? (
                      <Plane className="h-5 w-5" />
                    ) : (
                      <Truck className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-brand-950">{q.serviceName}</p>
                    <p className="text-xs text-slate-600">
                      Approx. {q.estimatedDays} {q.estimatedDays === 1 ? 'day' : 'days'} •{' '}
                      {activeCategoryMeta.label}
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
            );
          })}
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
