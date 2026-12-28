'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import { Calculator, CheckCircle2, Plane, Truck, Zap } from 'lucide-react';
import { api } from '@/lib/api';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { hasErrors, inputErrorClass, isValidPincode, type FieldErrors } from '@/lib/validation';
import { formatCurrency, formatDate, formatWeight } from '@/lib/utils';

interface RateQuote {
  courierCode: string;
  courierName: string;
  serviceName: string;
  mode: 'air' | 'surface';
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

export default function RateCalculatorPage() {
  const [form, setForm] = useState({
    pickupPincode: '400053',
    deliveryPincode: '110001',
    weightGrams: '500',
    lengthCm: '20',
    breadthCm: '15',
    heightCm: '8',
    paymentMode: 'prepaid' as 'prepaid' | 'cod',
    declaredValue: '1500',
  });
  const [errors, setErrors] = useState<FieldErrors<keyof typeof form>>({});
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    rates: RateQuote[];
    serviceability: { zone: string; codAvailable: boolean; serviceable: boolean };
    cached: boolean;
  } | null>(null);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: FieldErrors<keyof typeof form> = {};
    if (!isValidPincode(form.pickupPincode)) next.pickupPincode = 'Enter a 6-digit pincode';
    if (!isValidPincode(form.deliveryPincode)) next.deliveryPincode = 'Enter a 6-digit pincode';
    if (!Number(form.weightGrams) || Number(form.weightGrams) < 50) next.weightGrams = 'Min 50 grams';
    if (!Number(form.lengthCm) || Number(form.lengthCm) < 1) next.lengthCm = 'Min 1 cm';
    if (!Number(form.breadthCm) || Number(form.breadthCm) < 1) next.breadthCm = 'Min 1 cm';
    if (!Number(form.heightCm) || Number(form.heightCm) < 1) next.heightCm = 'Min 1 cm';
    if (!Number(form.declaredValue) || Number(form.declaredValue) < 1) next.declaredValue = 'Min ₹1';

    setErrors(next);
    if (hasErrors(next)) {
      toast.error('Please fix the highlighted fields');
      return;
    }

    setLoading(true);
    try {
      const res = await api.post<typeof result>('/couriers/rates', {
        pickupPincode: form.pickupPincode,
        deliveryPincode: form.deliveryPincode,
        weightGrams: Number(form.weightGrams),
        lengthCm: Number(form.lengthCm),
        breadthCm: Number(form.breadthCm),
        heightCm: Number(form.heightCm),
        paymentMode: form.paymentMode,
        declaredValue: Number(form.declaredValue),
      });
      setResult(res.data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Rate calculation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-brand-950">Shipping Rate Calculator</h2>
        <p className="text-xs text-slate-500">
          Compare live courier rates, volumetric weight slabs, and delivery SLAs across India.
        </p>
      </div>

      <form noValidate onSubmit={handleCalculate} className="surface-card p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label-text">
              Pickup Pincode <RequiredMark />
            </label>
            <input
              maxLength={6}
              className={`input-field ${inputErrorClass(errors.pickupPincode)}`}
              value={form.pickupPincode}
              onChange={(e) => updateField('pickupPincode', e.target.value.replace(/\D/g, ''))}
            />
            <FieldError message={errors.pickupPincode} />
          </div>
          <div>
            <label className="label-text">
              Delivery Pincode <RequiredMark />
            </label>
            <input
              maxLength={6}
              className={`input-field ${inputErrorClass(errors.deliveryPincode)}`}
              value={form.deliveryPincode}
              onChange={(e) => updateField('deliveryPincode', e.target.value.replace(/\D/g, ''))}
            />
            <FieldError message={errors.deliveryPincode} />
          </div>
          <div>
            <label className="label-text">
              Dead Weight (grams) <RequiredMark />
            </label>
            <input
              type="number"
              min={50}
              className={`input-field ${inputErrorClass(errors.weightGrams)}`}
              value={form.weightGrams}
              onChange={(e) => updateField('weightGrams', e.target.value)}
            />
            <FieldError message={errors.weightGrams} />
          </div>
          <div>
            <label className="label-text">Payment Mode</label>
            <select
              className="input-field"
              value={form.paymentMode}
              onChange={(e) => updateField('paymentMode', e.target.value)}
            >
              <option value="prepaid">Prepaid</option>
              <option value="cod">Cash on Delivery (COD)</option>
            </select>
          </div>
          <div>
            <label className="label-text">
              Length (cm) <RequiredMark />
            </label>
            <input
              type="number"
              min={1}
              className={`input-field ${inputErrorClass(errors.lengthCm)}`}
              value={form.lengthCm}
              onChange={(e) => updateField('lengthCm', e.target.value)}
            />
            <FieldError message={errors.lengthCm} />
          </div>
          <div>
            <label className="label-text">
              Breadth (cm) <RequiredMark />
            </label>
            <input
              type="number"
              min={1}
              className={`input-field ${inputErrorClass(errors.breadthCm)}`}
              value={form.breadthCm}
              onChange={(e) => updateField('breadthCm', e.target.value)}
            />
            <FieldError message={errors.breadthCm} />
          </div>
          <div>
            <label className="label-text">
              Height (cm) <RequiredMark />
            </label>
            <input
              type="number"
              min={1}
              className={`input-field ${inputErrorClass(errors.heightCm)}`}
              value={form.heightCm}
              onChange={(e) => updateField('heightCm', e.target.value)}
            />
            <FieldError message={errors.heightCm} />
          </div>
          <div>
            <label className="label-text">
              Shipment Value (₹) <RequiredMark />
            </label>
            <input
              type="number"
              min={1}
              className={`input-field ${inputErrorClass(errors.declaredValue)}`}
              value={form.declaredValue}
              onChange={(e) => updateField('declaredValue', e.target.value)}
            />
            <FieldError message={errors.declaredValue} />
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="submit" disabled={loading} className="btn-primary px-7">
            <Calculator className="h-4 w-4" />
            {loading ? 'Calculating…' : 'Compare Courier Rates'}
          </button>
        </div>
      </form>

      {result && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs font-semibold text-brand-800">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Zone: {result.serviceability.zone.replace('_', ' ').toUpperCase()} • COD:{' '}
              {result.serviceability.codAvailable ? 'Available' : 'Not Available'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-brand-700">
              <Zap className="h-3 w-3" /> {result.cached ? 'Served from Redis Cache' : 'Live Quote'}
            </span>
          </div>

          <div className="grid gap-4">
            {result.rates.map((r, i) => (
              <div
                key={r.courierCode}
                className={`surface-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center ${
                  i === 0 ? 'border-brand-400 ring-2 ring-brand-100' : ''
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    {r.mode === 'air' ? <Plane className="h-5 w-5" /> : <Truck className="h-5 w-5" />}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-brand-950">{r.serviceName}</h3>
                      {i === 0 && (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                          Best Value
                        </span>
                      )}
                      <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">
                        {r.mode}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Est. {r.estimatedDays} day(s) ({formatDate(r.estimatedDeliveryDate)}) • Charged{' '}
                      {formatWeight(r.chargedWeightGrams)} • Rating ★ {r.rating}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-400">{r.features.join(' · ')}</p>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-2xl font-extrabold text-brand-950">
                    {formatCurrency(r.totalCharge)}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Base {formatCurrency(r.baseCharge)}
                    {r.codCharge > 0 ? ` + COD ${formatCurrency(r.codCharge)}` : ''} + GST{' '}
                    {formatCurrency(r.gstAmount)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
