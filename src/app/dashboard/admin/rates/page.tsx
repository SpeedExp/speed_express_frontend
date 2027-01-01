'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Barcode, Edit3, Plus, Save, SlidersHorizontal, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { CustomSelect } from '@/components/CustomSelect';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { hasErrors, inputErrorClass, type FieldErrors } from '@/lib/validation';
import { formatCurrency } from '@/lib/utils';

type CourierCategory = 'by_road' | 'by_air' | 'premium';
type ShipmentType = 'document' | '1_5_kg' | '1_kg';

const CATEGORY_LABELS: Record<CourierCategory, string> = {
  by_road: 'By Road',
  by_air: 'By Air',
  premium: 'Premium',
};

const TYPE_OPTIONS: Array<{ value: ShipmentType; label: string }> = [
  { value: 'document', label: 'Document' },
  { value: '1_5_kg', label: '1/5 KG' },
  { value: '1_kg', label: '1 KG' },
];

interface RateCard {
  _id: string;
  courierCode: string;
  courierName: string;
  serviceName: string;
  mode: 'air' | 'surface';
  courierCategory: CourierCategory;
  availableShipmentTypes: ShipmentType[];
  useBarcodeInventory: boolean;
  barcodeStats?: { available: number; assigned: number; void: number; total: number };
  awbPrefix: string;
  base500g: number;
  extra500g: number;
  codPercent: number;
  codMin: number;
  platformMarkupPercent: number;
  speedBonusDays: number;
  rating: number;
  features: string[];
  isActive: boolean;
}

const EMPTY_FORM = {
  courierCode: '',
  courierName: '',
  serviceName: '',
  mode: 'surface' as 'air' | 'surface',
  courierCategory: 'by_road' as CourierCategory,
  availableShipmentTypes: ['document', '1_5_kg', '1_kg'] as ShipmentType[],
  useBarcodeInventory: true,
  awbPrefix: 'SX',
  base500g: '50',
  extra500g: '25',
  codPercent: '1.8',
  codMin: '30',
  platformMarkupPercent: '10',
  speedBonusDays: '0',
  rating: '4.6',
  features: 'Live Tracking, PAN India COD',
  isActive: true,
};

export default function AdminRatesPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors<string>>({});

  const { data: cards, isLoading } = useQuery({
    queryKey: ['admin-rates'],
    queryFn: async () => (await api.get<{ items: RateCard[] }>('/admin/rates')).data.items,
  });

  const saveMutation = useMutation({
    mutationFn: async () =>
      api.put('/admin/rates', {
        courierCode: form.courierCode.trim().toLowerCase(),
        courierName: form.courierName.trim(),
        serviceName: form.serviceName.trim(),
        mode: form.mode,
        courierCategory: form.courierCategory,
        availableShipmentTypes: form.availableShipmentTypes,
        useBarcodeInventory: form.useBarcodeInventory,
        awbPrefix: form.awbPrefix.trim().toUpperCase(),
        base500g: Number(form.base500g),
        extra500g: Number(form.extra500g),
        codPercent: Number(form.codPercent) / 100,
        codMin: Number(form.codMin),
        platformMarkupPercent: Number(form.platformMarkupPercent),
        speedBonusDays: Number(form.speedBonusDays),
        rating: Number(form.rating),
        features: form.features
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        isActive: form.isActive,
      }),
    onSuccess: () => {
      toast.success('Courier configuration saved & Redis cache refreshed!');
      setEditing(false);
      setErrors({});
      qc.invalidateQueries({ queryKey: ['admin-rates'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to save rate card'),
  });

  const openEdit = (card: RateCard) => {
    setForm({
      courierCode: card.courierCode,
      courierName: card.courierName,
      serviceName: card.serviceName,
      mode: card.mode,
      courierCategory: card.courierCategory || (card.mode === 'air' ? 'by_air' : 'by_road'),
      availableShipmentTypes: card.availableShipmentTypes?.length
        ? card.availableShipmentTypes
        : ['document', '1_5_kg', '1_kg'],
      useBarcodeInventory: card.useBarcodeInventory !== false,
      awbPrefix: card.awbPrefix,
      base500g: String(card.base500g),
      extra500g: String(card.extra500g),
      codPercent: String(Math.round(card.codPercent * 10000) / 100),
      codMin: String(card.codMin),
      platformMarkupPercent: String(card.platformMarkupPercent ?? 0),
      speedBonusDays: String(card.speedBonusDays),
      rating: String(card.rating),
      features: (card.features || []).join(', '),
      isActive: card.isActive,
    });
    setErrors({});
    setEditing(true);
  };

  const toggleShipmentType = (type: ShipmentType) => {
    setForm((prev) => {
      const exists = prev.availableShipmentTypes.includes(type);
      const next = exists
        ? prev.availableShipmentTypes.filter((t) => t !== type)
        : [...prev.availableShipmentTypes, type];
      return { ...prev, availableShipmentTypes: next };
    });
    setErrors((p) => ({ ...p, availableShipmentTypes: undefined }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const next: FieldErrors<string> = {};
    if (!form.courierCode.trim()) next.courierCode = 'Courier code required';
    if (!form.courierName.trim()) next.courierName = 'Carrier name required';
    if (!form.serviceName.trim()) next.serviceName = 'Service name required';
    if (!form.awbPrefix.trim() || form.awbPrefix.trim().length < 2) next.awbPrefix = '2–6 char prefix';
    if (form.availableShipmentTypes.length === 0) next.availableShipmentTypes = 'Select at least one shipment type';
    if (Number(form.base500g) < 1) next.base500g = 'Min ₹1';
    if (Number(form.extra500g) < 0) next.extra500g = 'Cannot be negative';
    if (Number(form.platformMarkupPercent) < 0 || Number(form.platformMarkupPercent) > 100) {
      next.platformMarkupPercent = '0–100%';
    }
    setErrors(next);
    if (hasErrors(next)) return;
    saveMutation.mutate();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-950">
            <SlidersHorizontal className="h-5 w-5 text-brand-600" /> Courier Configuration, Rates &amp; Barcodes
          </h2>
          <p className="text-xs text-slate-500">
            Configure courier category (By Road / By Air / Premium), supported shipment types, markup %, and barcode pool.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/admin/barcodes" className="btn-secondary text-xs">
            <Barcode className="h-4 w-4" /> Barcode Inventory
          </Link>
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_FORM);
              setErrors({});
              setEditing(true);
            }}
            className="btn-primary text-xs"
          >
            <Plus className="h-4 w-4" /> Add Courier
          </button>
        </div>
      </div>

      <div className="grid gap-4">
        {isLoading && <div className="surface-card p-8 text-center text-slate-400">Loading courier rate cards…</div>}
        {cards?.map((c) => {
          const customerBase500 = Math.round(c.base500g * (1 + (c.platformMarkupPercent || 0) / 100) * 100) / 100;
          const profit500 = Math.round((customerBase500 - c.base500g) * 100) / 100;
          return (
            <div key={c._id} className="surface-card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-brand-950">{c.serviceName}</h3>
                  <span className="rounded-full bg-brand-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                    {CATEGORY_LABELS[c.courierCategory || 'by_road']}
                  </span>
                  <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">{c.mode}</span>
                  <span className="font-mono text-xs text-slate-400">[{c.courierCode}]</span>
                  <StatusBadge status={c.isActive ? 'active' : 'suspended'} />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
                  <span>Carrier Cost (500g): <strong>{formatCurrency(c.base500g)}</strong></span>
                  <span>Margin: <strong className="text-emerald-600">{c.platformMarkupPercent}% (+{formatCurrency(profit500)})</strong></span>
                  <span>Seller Base (500g): <strong className="text-brand-900">{formatCurrency(customerBase500)}</strong></span>
                  <span>
                    Types:{' '}
                    <strong>
                      {(c.availableShipmentTypes || ['document', '1_5_kg', '1_kg'])
                        .map((t) => TYPE_OPTIONS.find((o) => o.value === t)?.label || t)
                        .join(', ')}
                    </strong>
                  </span>
                </div>
                {c.useBarcodeInventory !== false && c.barcodeStats && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${c.barcodeStats.available === 0 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      Barcodes Available: {c.barcodeStats.available}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-600">
                      Used: {c.barcodeStats.assigned}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Link href="/dashboard/admin/barcodes" className="btn-secondary text-xs">
                  <Barcode className="h-3.5 w-3.5" /> Barcodes
                </Link>
                <button type="button" onClick={() => openEdit(c)} className="btn-primary text-xs">
                  <Edit3 className="h-3.5 w-3.5" /> Configure
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit / Create Rate Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-brand-950">Configure Courier &amp; Barcode Pool</h3>
              <button type="button" onClick={() => setEditing(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label-text">Courier Code <RequiredMark /></label>
                  <input className={`input-field font-mono ${inputErrorClass(errors.courierCode)}`} value={form.courierCode} onChange={(e) => setForm({ ...form, courierCode: e.target.value })} placeholder="speedx-road" />
                  <FieldError message={errors.courierCode} />
                </div>
                <div>
                  <label className="label-text">Carrier Name <RequiredMark /></label>
                  <input className={`input-field ${inputErrorClass(errors.courierName)}`} value={form.courierName} onChange={(e) => setForm({ ...form, courierName: e.target.value })} placeholder="Speed Express" />
                  <FieldError message={errors.courierName} />
                </div>
                <div>
                  <label className="label-text">Courier Category <RequiredMark /></label>
                  <CustomSelect<CourierCategory>
                    ariaLabel="Courier category"
                    value={form.courierCategory}
                    onChange={(cat) => {
                      setForm({
                        ...form,
                        courierCategory: cat,
                        mode: cat === 'by_road' ? 'surface' : 'air',
                      });
                    }}
                    options={[
                      { value: 'by_road', label: 'By Road', dotClass: 'bg-blue-500', description: 'Surface mode' },
                      { value: 'by_air', label: 'By Air', dotClass: 'bg-sky-500', description: 'Air mode' },
                      { value: 'premium', label: 'Premium', dotClass: 'bg-indigo-500', description: 'Priority air mode' },
                    ]}
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="label-text">Service Display Name <RequiredMark /></label>
                  <input className={`input-field ${inputErrorClass(errors.serviceName)}`} value={form.serviceName} onChange={(e) => setForm({ ...form, serviceName: e.target.value })} placeholder="SpeedX Priority Air" />
                  <FieldError message={errors.serviceName} />
                </div>
                <div>
                  <label className="label-text">AWB Prefix <RequiredMark /></label>
                  <input maxLength={6} className={`input-field font-mono uppercase ${inputErrorClass(errors.awbPrefix)}`} value={form.awbPrefix} onChange={(e) => setForm({ ...form, awbPrefix: e.target.value })} />
                  <FieldError message={errors.awbPrefix} />
                </div>
              </div>

              {/* Supported Shipment Types */}
              <div className="rounded-xl border border-brand-100 bg-brand-50/40 p-3.5">
                <label className="label-text">Available Shipment Types <RequiredMark /></label>
                <div className="mt-1.5 flex flex-wrap gap-4">
                  {TYPE_OPTIONS.map((opt) => (
                    <label key={opt.value} className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-brand-950">
                      <input
                        type="checkbox"
                        checked={form.availableShipmentTypes.includes(opt.value)}
                        onChange={() => toggleShipmentType(opt.value)}
                        className="h-4 w-4 rounded border-slate-300 text-brand-600"
                      />
                      {opt.label}
                    </label>
                  ))}
                </div>
                <FieldError message={errors.availableShipmentTypes} />
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="label-text">Base 500g (₹) <RequiredMark /></label>
                  <input type="number" className={`input-field ${inputErrorClass(errors.base500g)}`} value={form.base500g} onChange={(e) => setForm({ ...form, base500g: e.target.value })} />
                  <FieldError message={errors.base500g} />
                </div>
                <div>
                  <label className="label-text">Extra 500g (₹) <RequiredMark /></label>
                  <input type="number" className={`input-field ${inputErrorClass(errors.extra500g)}`} value={form.extra500g} onChange={(e) => setForm({ ...form, extra500g: e.target.value })} />
                  <FieldError message={errors.extra500g} />
                </div>
                <div>
                  <label className="label-text">Your Markup % <RequiredMark /></label>
                  <input type="number" step="0.5" className={`input-field ${inputErrorClass(errors.platformMarkupPercent)}`} value={form.platformMarkupPercent} onChange={(e) => setForm({ ...form, platformMarkupPercent: e.target.value })} />
                  <FieldError message={errors.platformMarkupPercent} />
                </div>
                <div>
                  <label className="label-text">COD % / Min</label>
                  <div className="flex gap-1">
                    <input type="number" step="0.1" className="input-field px-2" value={form.codPercent} onChange={(e) => setForm({ ...form, codPercent: e.target.value })} />
                    <input type="number" className="input-field px-2" value={form.codMin} onChange={(e) => setForm({ ...form, codMin: e.target.value })} />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1 text-sm">
                <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-brand-950">
                  <input type="checkbox" checked={form.useBarcodeInventory} onChange={(e) => setForm({ ...form, useBarcodeInventory: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                  Require Barcode Inventory Pool (Strict)
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-brand-950">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                  Active for Sellers
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saveMutation.isPending} className="btn-primary">
                  <Save className="h-4 w-4" /> {saveMutation.isPending ? 'Saving…' : 'Save & Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
