'use client';

import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  ArrowLeftRight,
  Box,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Crown,
  FileText,
  Loader2,
  MapPin,
  Plane,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { api } from '@/lib/api';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { hasErrors, inputErrorClass, isValidPincode, type FieldErrors } from '@/lib/validation';
import { formatCurrency, formatDate, formatWeight } from '@/lib/utils';

type CourierCategory = 'by_road' | 'by_air' | 'premium';
type ShipmentKind = 'parcel' | 'document';

interface RateQuote {
  courierCode: string;
  courierName: string;
  serviceName: string;
  mode: 'air' | 'surface';
  courierCategory?: CourierCategory;
  useBarcodeInventory?: boolean;
  estimatedDays: number;
  estimatedDeliveryDate: string;
  chargedWeightGrams: number;
  baseCharge: number;
  codCharge: number;
  gstAmount: number;
  totalCharge: number;
  rating: number;
  serviceable: boolean;
  features: string[];
}

interface BarcodeAvailItem {
  courierCategory: CourierCategory;
  shipmentType: 'document' | '1_5_kg' | '1_kg';
  available: number;
  sharedAvailable?: number;
  byCourier?: Record<string, number>;
}

const CATEGORY_OPTIONS: Array<{
  value: CourierCategory;
  label: string;
  hint: string;
  icon: typeof Truck;
}> = [
  { value: 'by_road', label: 'By Road', hint: 'Economical surface delivery', icon: Truck },
  { value: 'by_air', label: 'By Air', hint: 'Fast metro air cargo', icon: Plane },
  { value: 'premium', label: 'Premium', hint: 'Priority express delivery', icon: Crown },
];

const WEIGHT_PRESETS = [
  { label: '0.5 kg', grams: '500' },
  { label: '1 kg', grams: '1000' },
  { label: '2 kg', grams: '2000' },
  { label: '5 kg', grams: '5000' },
];

function inferCategory(q: RateQuote): CourierCategory {
  if (q.courierCategory === 'by_road' || q.courierCategory === 'by_air' || q.courierCategory === 'premium') {
    return q.courierCategory;
  }
  if (q.courierCode === 'bluedart-air' || /blue dart|apex|premium/i.test(q.serviceName)) {
    return 'premium';
  }
  return q.mode === 'air' ? 'by_air' : 'by_road';
}

function computeWeight(actualRaw: number, lRaw: number, bRaw: number, hRaw: number) {
  const actualGrams = Math.max(0, Number.isFinite(actualRaw) ? actualRaw : 0);
  const l = Math.max(0, Number.isFinite(lRaw) ? lRaw : 0);
  const b = Math.max(0, Number.isFinite(bRaw) ? bRaw : 0);
  const h = Math.max(0, Number.isFinite(hRaw) ? hRaw : 0);
  const volumeCm3 = l * b * h;
  const volGrams = volumeCm3 > 0 ? Math.max(1, Math.ceil((volumeCm3 * 1000) / 5000 - 1e-9)) : 0;
  const billedGrams =
    Math.max(actualGrams, volGrams) > 0
      ? Math.max(500, Math.ceil(Math.max(actualGrams, volGrams) / 500 - 1e-9) * 500)
      : 500;
  return {
    actualGrams,
    volumeCm3,
    volGrams,
    billedGrams,
    isVolHigher: volGrams > actualGrams && volGrams > 0,
  };
}

export default function RateCalculatorPage() {
  const [category, setCategory] = useState<CourierCategory>('by_road');
  const [shipmentKind, setShipmentKind] = useState<ShipmentKind>('parcel');
  const [expandedCode, setExpandedCode] = useState<string | null>(null);
  const [form, setForm] = useState({
    pickupPincode: '400072',
    deliveryPincode: '110001',
    weightGrams: '500',
    lengthCm: '20',
    breadthCm: '15',
    heightCm: '10',
    paymentMode: 'prepaid' as 'prepaid' | 'cod',
  });
  const [errors, setErrors] = useState<FieldErrors<keyof typeof form>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    rates: RateQuote[];
    serviceability: { zone: string; codAvailable: boolean; serviceable: boolean };
    cached: boolean;
  } | null>(null);

  const { data: pickups } = useQuery({
    queryKey: ['pickup-addresses'],
    queryFn: async () =>
      (await api.get<{ items: Array<{ pincode: string; isDefault: boolean }> }>('/organizations/pickup-addresses'))
        .data.items,
  });

  const { data: barcodeAvailability } = useQuery({
    queryKey: ['barcode-availability'],
    queryFn: async () =>
      (await api.get<{ items: BarcodeAvailItem[] }>('/couriers/barcode-availability')).data.items,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  useEffect(() => {
    const defPin = pickups?.find((p) => p.isDefault)?.pincode || pickups?.[0]?.pincode;
    if (defPin) {
      setForm((prev) => (prev.pickupPincode === '400072' ? { ...prev, pickupPincode: defPin } : prev));
    }
  }, [pickups]);

  const weightCalc = computeWeight(
    Number(form.weightGrams) || 0,
    Number(form.lengthCm) || 0,
    Number(form.breadthCm) || 0,
    Number(form.heightCm) || 0,
  );

  const updateField = <K extends keyof typeof form>(field: K, value: (typeof form)[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleShipmentKind = (kind: ShipmentKind) => {
    setShipmentKind(kind);
    if (kind === 'document') {
      setForm((prev) => ({
        ...prev,
        weightGrams: '250',
        lengthCm: '30',
        breadthCm: '23',
        heightCm: '2',
      }));
    } else {
      setForm((prev) => ({
        ...prev,
        weightGrams: '500',
        lengthCm: '20',
        breadthCm: '15',
        heightCm: '10',
      }));
    }
    setResult(null);
    setExpandedCode(null);
  };

  const handleSwap = () => {
    setForm((prev) => ({
      ...prev,
      pickupPincode: prev.deliveryPincode,
      deliveryPincode: prev.pickupPincode,
    }));
    setResult(null);
    setExpandedCode(null);
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: FieldErrors<keyof typeof form> = {};
    if (!isValidPincode(form.pickupPincode)) next.pickupPincode = 'Enter a 6-digit pincode';
    if (!isValidPincode(form.deliveryPincode)) next.deliveryPincode = 'Enter a 6-digit pincode';
    const w = Number(form.weightGrams);
    if (!w || w < 50 || w > 100000) next.weightGrams = '50 g – 100,000 g';
    const l = Number(form.lengthCm);
    if (!l || l < 1 || l > 300) next.lengthCm = '1 – 300 cm';
    const b = Number(form.breadthCm);
    if (!b || b < 1 || b > 300) next.breadthCm = '1 – 300 cm';
    const h = Number(form.heightCm);
    if (!h || h < 1 || h > 300) next.heightCm = '1 – 300 cm';

    setErrors(next);
    if (hasErrors(next)) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    setLoading(true);
    setExpandedCode(null);
    try {
      const res = await api.post<typeof result>('/couriers/rates', {
        pickupPincode: form.pickupPincode,
        deliveryPincode: form.deliveryPincode,
        weightGrams: w,
        lengthCm: l,
        breadthCm: b,
        heightCm: h,
        paymentMode: form.paymentMode,
        declaredValue: 1000,
      });
      setResult(res.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Rate calculation failed');
    } finally {
      setLoading(false);
    }
  };

  const activeCategoryMeta =
    CATEGORY_OPTIONS.find((opt) => opt.value === category) ?? CATEGORY_OPTIONS[0];
  const filteredRates = result ? result.rates.filter((r) => inferCategory(r) === category) : [];
  const cheapestByCategory = result
    ? CATEGORY_OPTIONS.map((opt) => {
        const list = result.rates.filter((r) => inferCategory(r) === opt.value);
        return {
          ...opt,
          count: list.length,
          minPrice: list.length ? Math.min(...list.map((r) => r.totalCharge)) : null,
        };
      })
    : [];
  const cheapestPrice = filteredRates.length
    ? Math.min(...filteredRates.map((r) => r.totalCharge))
    : null;
  const fastestDays = filteredRates.length
    ? Math.min(...filteredRates.map((r) => r.estimatedDays))
    : null;

  const inferredSlab =
    weightCalc.billedGrams <= 500
      ? 'document'
      : weightCalc.billedGrams <= 1000
        ? '1_kg'
        : '1_5_kg';

  const getStock = (cat: CourierCategory, courierCode: string) => {
    const bucket = barcodeAvailability?.find(
      (b) => b.courierCategory === cat && b.shipmentType === inferredSlab,
    );
    if (!bucket) return 0;
    if (bucket.byCourier !== undefined) {
      return (bucket.byCourier[courierCode.toLowerCase()] ?? 0) + (bucket.sharedAvailable ?? 0);
    }
    return bucket.available ?? 0;
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-brand-950">Shipping Rate Calculator</h2>
        <p className="text-xs text-slate-500">
          Compare live By Road, By Air, and Premium courier rates with volumetric weight and 18%
          GST breakdown.
        </p>
      </div>

      {/* Main Calculator Card (matches Landing Page Shipping Cost Check) */}
      <div className="overflow-hidden rounded-3xl border border-brand-200/80 bg-white shadow-soft">
        <div className="bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 px-5 py-4 text-white sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-cyanbrand-400 ring-1 ring-white/15">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold">Shipping Cost Check</h3>
                <p className="text-xs text-brand-200">
                  By Road, By Air &amp; Premium • Volumetric weight &amp; GST breakdown
                </p>
              </div>
            </div>
            <span className="rounded-full border border-cyanbrand-400/30 bg-cyanbrand-400/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-cyanbrand-400">
              Live Rates
            </span>
          </div>
        </div>

        <form noValidate onSubmit={handleCalculate} className="space-y-4 p-5 sm:p-6">
          {/* Row 1: Service Mode + Shipment Type */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="label-text mb-0">Service Mode</span>
                <span className="hidden text-[11px] font-medium text-brand-600 sm:inline">
                  {activeCategoryMeta.hint}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1">
                {CATEGORY_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = category === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setCategory(opt.value);
                        setExpandedCode(null);
                      }}
                      className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-bold transition ${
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

            <div className="lg:col-span-5">
              <span className="label-text mb-1.5">Shipment Type</span>
              <div className="grid h-[40px] grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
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
                      onClick={() => handleShipmentKind(opt.value)}
                      className={`flex items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-bold transition ${
                        active
                          ? 'bg-white text-brand-900 shadow-sm ring-1 ring-brand-200/80'
                          : 'text-slate-600 hover:text-brand-900'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 2: Pincodes (with Swap) + Payment Mode */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="relative grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 lg:col-span-7">
              <div>
                <label className="mb-1.5 flex h-4 items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <MapPin className="h-3 w-3 text-brand-600" /> Pickup Pincode <RequiredMark />
                </label>
                <input
                  inputMode="numeric"
                  maxLength={6}
                  className={`input-field h-[42px] font-mono font-semibold tracking-wider sm:pr-5 ${inputErrorClass(errors.pickupPincode)}`}
                  value={form.pickupPincode}
                  onChange={(e) => updateField('pickupPincode', e.target.value.replace(/\D/g, ''))}
                  placeholder="400072"
                />
                <FieldError message={errors.pickupPincode} />
              </div>

              <button
                type="button"
                onClick={handleSwap}
                title="Swap pincodes"
                aria-label="Swap pickup and delivery pincodes"
                className="hidden h-7 w-7 items-center justify-center rounded-full border border-brand-200 bg-white text-brand-700 shadow-sm transition hover:border-brand-400 hover:bg-brand-50 sm:absolute sm:left-1/2 sm:top-[29px] sm:z-10 sm:flex sm:-translate-x-1/2"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>

              <div>
                <label className="mb-1.5 flex h-4 items-center gap-1 text-xs font-semibold uppercase tracking-wide text-slate-600">
                  <MapPin className="h-3 w-3 text-cyanbrand-500" /> Delivery Pincode <RequiredMark />
                </label>
                <input
                  inputMode="numeric"
                  maxLength={6}
                  className={`input-field h-[42px] font-mono font-semibold tracking-wider sm:pl-5 ${inputErrorClass(errors.deliveryPincode)}`}
                  value={form.deliveryPincode}
                  onChange={(e) => updateField('deliveryPincode', e.target.value.replace(/\D/g, ''))}
                  placeholder="110001"
                />
                <FieldError message={errors.deliveryPincode} />
              </div>
            </div>

            <div className="lg:col-span-5">
              <span className="label-text mb-1.5">Payment Mode</span>
              <div className="grid h-[42px] grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                {[
                  { value: 'prepaid' as const, label: 'Prepaid' },
                  { value: 'cod' as const, label: 'Cash on Delivery' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateField('paymentMode', opt.value)}
                    className={`rounded-lg px-2 text-xs font-bold transition ${
                      form.paymentMode === opt.value
                        ? 'bg-white text-brand-900 shadow-sm ring-1 ring-brand-200/80'
                        : 'text-slate-600 hover:text-brand-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 3: Weight + Dimensions + Live Math Breakdown */}
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                  <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                    Weight (g) <RequiredMark />
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {WEIGHT_PRESETS.map((p) => (
                      <button
                        key={p.grams}
                        type="button"
                        onClick={() => updateField('weightGrams', p.grams)}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                          form.weightGrams === p.grams
                            ? 'bg-brand-600 text-white'
                            : 'bg-brand-100/80 text-brand-700 hover:bg-brand-200/80'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  type="number"
                  min={50}
                  max={100000}
                  className={`input-field h-[40px] bg-white font-mono font-semibold ${inputErrorClass(errors.weightGrams)}`}
                  value={form.weightGrams}
                  onChange={(e) => updateField('weightGrams', e.target.value)}
                />
                <FieldError message={errors.weightGrams} />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  Length (cm) <RequiredMark />
                </label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  className={`input-field h-[40px] bg-white font-mono font-semibold ${inputErrorClass(errors.lengthCm)}`}
                  value={form.lengthCm}
                  onChange={(e) => updateField('lengthCm', e.target.value)}
                />
                <FieldError message={errors.lengthCm} />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  Breadth (cm) <RequiredMark />
                </label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  className={`input-field h-[40px] bg-white font-mono font-semibold ${inputErrorClass(errors.breadthCm)}`}
                  value={form.breadthCm}
                  onChange={(e) => updateField('breadthCm', e.target.value)}
                />
                <FieldError message={errors.breadthCm} />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                  Height (cm) <RequiredMark />
                </label>
                <input
                  type="number"
                  min={1}
                  max={300}
                  className={`input-field h-[40px] bg-white font-mono font-semibold ${inputErrorClass(errors.heightCm)}`}
                  value={form.heightCm}
                  onChange={(e) => updateField('heightCm', e.target.value)}
                />
                <FieldError message={errors.heightCm} />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 text-xs text-slate-600">
              <span className="font-mono text-[11px]">
                ({form.lengthCm || 0} × {form.breadthCm || 0} × {form.heightCm || 0}) ={' '}
                {weightCalc.volumeCm3.toLocaleString('en-IN')} cm³ ÷ 5000 ={' '}
                {(weightCalc.volGrams / 1000).toFixed(2)} kg
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <span>
                  Actual: <strong className="text-slate-900">{formatWeight(weightCalc.actualGrams)}</strong>
                </span>
                <span>
                  Volumetric:{' '}
                  <strong className={weightCalc.isVolHigher ? 'text-amber-700' : 'text-slate-900'}>
                    {formatWeight(weightCalc.volGrams)}
                  </strong>
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    weightCalc.isVolHigher
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-brand-100 text-brand-800'
                  }`}
                >
                  Billed: {formatWeight(weightCalc.billedGrams)} (0.5 kg slab)
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button type="submit" disabled={loading} className="btn-primary px-7 py-3">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Calculating…
                </>
              ) : (
                <>
                  <Calculator className="h-4 w-4" /> Check {activeCategoryMeta.label} Cost
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Quick 3-Mode Comparison Strip */}
          <div className="grid grid-cols-3 gap-3">
            {cheapestByCategory.map((item) => {
              const Icon = item.icon;
              const active = item.value === category;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    setCategory(item.value);
                    setExpandedCode(null);
                  }}
                  className={`rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-brand-600 bg-brand-600 text-white shadow-glow'
                      : 'border-brand-100 bg-white text-slate-800 hover:border-brand-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-bold">
                      <Icon className="h-3.5 w-3.5" /> {item.label}
                    </span>
                    <span
                      className={`text-[10px] font-semibold ${
                        active ? 'text-brand-100' : 'text-slate-400'
                      }`}
                    >
                      {item.count}
                    </span>
                  </div>
                  <p className="mt-1 text-lg font-extrabold">
                    {item.minPrice !== null ? formatCurrency(item.minPrice) : '—'}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Zone & Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-xs font-semibold text-brand-900">
            <span className="inline-flex flex-wrap items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Zone: {result.serviceability.zone.replace('_', ' ').toUpperCase()}</span>
              <span>•</span>
              <span>COD: {result.serviceability.codAvailable ? 'Available' : 'Unavailable'}</span>
              <span>•</span>
              <span>
                {filteredRates.length} {filteredRates.length === 1 ? 'partner' : 'partners'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-brand-700">
              <Zap className="h-3 w-3" /> {result.cached ? 'Cached Quote' : 'Live Quote'}
            </span>
          </div>

          {/* Scrollable All-Partner Cards */}
          {filteredRates.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm text-slate-500">
              No active courier partners configured for{' '}
              <strong>{activeCategoryMeta.label}</strong>. Switch to another mode above.
            </div>
          ) : (
            <div className="light-scroll max-h-[460px] space-y-3 overflow-y-auto pr-1">
              {filteredRates.map((r) => {
                const isCheapest = filteredRates.length > 1 && r.totalCharge === cheapestPrice;
                const isFastest =
                  filteredRates.length > 1 && r.estimatedDays === fastestDays && !isCheapest;
                const isOpen = expandedCode === r.courierCode;
                const stock = getStock(inferCategory(r), r.courierCode);
                return (
                  <div
                    key={r.courierCode}
                    className={`surface-card overflow-hidden transition ${
                      isCheapest ? 'border-brand-400 ring-2 ring-brand-100' : ''
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                      <div className="flex items-start gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                          {inferCategory(r) === 'premium' ? (
                            <Crown className="h-5 w-5" />
                          ) : r.mode === 'air' ? (
                            <Plane className="h-5 w-5" />
                          ) : (
                            <Truck className="h-5 w-5" />
                          )}
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-brand-950">{r.serviceName}</h3>
                            {isCheapest && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                                Best Value
                              </span>
                            )}
                            {isFastest && (
                              <span className="rounded-full bg-cyanbrand-400/20 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">
                                Fastest
                              </span>
                            )}
                            <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">
                              {r.mode}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                            <span>
                              Est. {r.estimatedDays} day(s) ({formatDate(r.estimatedDeliveryDate)})
                            </span>
                            <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                              {r.rating}
                            </span>
                            <span>Charged: {formatWeight(r.chargedWeightGrams)}</span>
                            {r.useBarcodeInventory !== false && (
                              <span
                                className={
                                  stock > 0
                                    ? 'font-semibold text-emerald-700'
                                    : 'font-semibold text-rose-600'
                                }
                              >
                                {stock} barcode{stock === 1 ? '' : 's'} left
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                        <p className="text-2xl font-extrabold text-brand-950">
                          {formatCurrency(r.totalCharge)}
                        </p>
                        <button
                          type="button"
                          onClick={() => setExpandedCode(isOpen ? null : r.courierCode)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:text-brand-950"
                        >
                          Price Breakup
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform ${
                              isOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="border-t border-slate-100 bg-brand-50/40 px-5 py-3 text-xs text-slate-700">
                        <div className="grid gap-1.5 sm:max-w-sm sm:ml-auto">
                          <div className="flex justify-between">
                            <span>Base Freight ({formatWeight(r.chargedWeightGrams)})</span>
                            <span className="font-semibold">{formatCurrency(r.baseCharge)}</span>
                          </div>
                          {r.codCharge > 0 && (
                            <div className="flex justify-between">
                              <span>COD Handling Fee</span>
                              <span className="font-semibold">{formatCurrency(r.codCharge)}</span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>GST (18%)</span>
                            <span className="font-semibold">{formatCurrency(r.gstAmount)}</span>
                          </div>
                          <div className="flex justify-between border-t border-brand-200 pt-1.5 font-extrabold text-brand-950">
                            <span>Total Payable</span>
                            <span>{formatCurrency(r.totalCharge)}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
