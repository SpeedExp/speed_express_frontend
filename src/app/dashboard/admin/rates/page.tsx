'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Edit3, Plus, Save, SlidersHorizontal, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { hasErrors, inputErrorClass, type FieldErrors } from '@/lib/validation';
import { formatCurrency } from '@/lib/utils';

interface RateCard {
  _id: string;
  courierCode: string;
  courierName: string;
  serviceName: string;
  mode: 'air' | 'surface';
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
  const [errors, setErrors] = useState<FieldErrors<keyof typeof EMPTY_FORM>>({});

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
      toast.success('Rate card saved & Redis quote cache refreshed!');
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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const next: FieldErrors<keyof typeof EMPTY_FORM> = {};
    if (!form.courierCode.trim()) next.courierCode = 'Courier code required';
    if (!form.courierName.trim()) next.courierName = 'Carrier name required';
    if (!form.serviceName.trim()) next.serviceName = 'Service name required';
    if (!form.awbPrefix.trim() || form.awbPrefix.trim().length < 2) next.awbPrefix = '2–6 char prefix';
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
            <SlidersHorizontal className="h-5 w-5 text-brand-600" /> Dynamic Rate Cards &amp; Markup Rules
          </h2>
          <p className="text-xs text-slate-500">
            Every rate change updates MongoDB and clears cached quotes instantly — sellers see your new pricing right away.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_FORM);
            setErrors({});
            setEditing(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" /> Add Rate Card
        </button>
      </div>

      <div className="grid gap-4">
        {isLoading && <div className="surface-card p-8 text-center text-slate-400">Loading rate cards…</div>}
        {cards?.map((c) => {
          const customerBase500 = Math.round(c.base500g * (1 + (c.platformMarkupPercent || 0) / 100) * 100) / 100;
          const profit500 = Math.round((customerBase500 - c.base500g) * 100) / 100;
          return (
            <div key={c._id} className="surface-card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-extrabold text-brand-950">{c.serviceName}</h3>
                  <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">{c.mode}</span>
                  <span className="font-mono text-xs text-slate-400">[{c.courierCode} • {c.awbPrefix}]</span>
                  <StatusBadge status={c.isActive ? 'active' : 'suspended'} />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-xs text-slate-600">
                  <span>Carrier Cost (500g): <strong>{formatCurrency(c.base500g)}</strong></span>
                  <span>Your Margin: <strong className="text-emerald-600">{c.platformMarkupPercent}% (+{formatCurrency(profit500)})</strong></span>
                  <span>Seller Base (500g): <strong className="text-brand-900">{formatCurrency(customerBase500)}</strong></span>
                  <span>Extra 500g: <strong>{formatCurrency(c.extra500g)}</strong></span>
                  <span>COD: <strong>{(c.codPercent * 100).toFixed(2)}% (min {formatCurrency(c.codMin)})</strong></span>
                </div>
              </div>
              <button type="button" onClick={() => openEdit(c)} className="btn-secondary shrink-0 text-xs">
                <Edit3 className="h-3.5 w-3.5" /> Edit Rate &amp; Margin
              </button>
            </div>
          );
        })}
      </div>

      {/* Edit / Create Rate Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-brand-950">Configure Courier Rate Card</h3>
              <button type="button" onClick={() => setEditing(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label-text">Courier Code <RequiredMark /></label>
                  <input className={`input-field font-mono ${inputErrorClass(errors.courierCode)}`} value={form.courierCode} onChange={(e) => setForm({ ...form, courierCode: e.target.value })} placeholder="speedx-express" />
                  <FieldError message={errors.courierCode} />
                </div>
                <div>
                  <label className="label-text">Carrier Name <RequiredMark /></label>
                  <input className={`input-field ${inputErrorClass(errors.courierName)}`} value={form.courierName} onChange={(e) => setForm({ ...form, courierName: e.target.value })} placeholder="Speed Express" />
                  <FieldError message={errors.courierName} />
                </div>
                <div>
                  <label className="label-text">AWB Prefix <RequiredMark /></label>
                  <input maxLength={6} className={`input-field font-mono uppercase ${inputErrorClass(errors.awbPrefix)}`} value={form.awbPrefix} onChange={(e) => setForm({ ...form, awbPrefix: e.target.value })} />
                  <FieldError message={errors.awbPrefix} />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="label-text">Service Display Name <RequiredMark /></label>
                  <input className={`input-field ${inputErrorClass(errors.serviceName)}`} value={form.serviceName} onChange={(e) => setForm({ ...form, serviceName: e.target.value })} placeholder="SpeedX Same-Day Air" />
                  <FieldError message={errors.serviceName} />
                </div>
                <div>
                  <label className="label-text">Mode</label>
                  <select className="input-field" value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value as 'air' | 'surface' })}>
                    <option value="air">Air</option>
                    <option value="surface">Surface</option>
                  </select>
                </div>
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

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="label-text">Features (comma separated)</label>
                  <input className="input-field" value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-brand-950">
                    <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-brand-600" />
                    Active for Sellers
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saveMutation.isPending} className="btn-primary">
                  <Save className="h-4 w-4" /> {saveMutation.isPending ? 'Saving…' : 'Save & Publish Rates'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
