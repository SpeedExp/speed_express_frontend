'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LifeBuoy, Plus, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { CustomSelect } from '@/components/CustomSelect';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { formatDateTime, formatStatusLabel } from '@/lib/utils';

interface Ticket {
  _id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  awb?: string;
  description: string;
  organizationId?: { name: string };
  createdAt: string;
}

interface AdminOrg {
  _id: string;
  name: string;
}

export default function AdminTicketsPage() {
  const qc = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({
    organizationId: '',
    subject: '',
    category: 'delivery_delay',
    priority: 'medium',
    awb: '',
    description: '',
  });
  const [errs, setErrs] = useState<{ organizationId?: string; subject?: string; description?: string }>({});

  const { data: orgs } = useQuery({
    queryKey: ['admin-orgs'],
    queryFn: async () => (await api.get<{ items: AdminOrg[] }>('/admin/organizations')).data.items,
  });

  const { data: tickets, isLoading } = useQuery({
    queryKey: ['admin-tickets'],
    queryFn: async () => (await api.get<{ items: Ticket[] }>('/admin/tickets')).data.items,
  });

  const createTicket = useMutation({
    mutationFn: async () => api.post('/admin/tickets', form),
    onSuccess: () => {
      toast.success('Support ticket created');
      setShowNew(false);
      setForm({ organizationId: '', subject: '', category: 'delivery_delay', priority: 'medium', awb: '', description: '' });
      qc.invalidateQueries({ queryKey: ['admin-tickets'] });
      qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed'),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) =>
      api.patch(`/admin/tickets/${id}`, { status }),
    onSuccess: () => {
      toast.success('Ticket status updated');
      qc.invalidateQueries({ queryKey: ['admin-tickets'] });
      qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
  });

  const submitNew = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errs = {};
    if (!form.organizationId) next.organizationId = 'Select an organization';
    if (form.subject.trim().length < 4) next.subject = 'Subject required (min 4 chars)';
    if (form.description.trim().length < 6) next.description = 'Description required';
    setErrs(next);
    if (Object.keys(next).length > 0) return;
    createTicket.mutate();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-950">
            <LifeBuoy className="h-5 w-5 text-brand-600" /> Support Tickets Desk
          </h2>
          <p className="text-xs text-slate-500">Track delivery delays, COD payouts, billing disputes, and NDR escalations.</p>
        </div>
        <button type="button" onClick={() => setShowNew(true)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> New Ticket
        </button>
      </div>

      <div className="grid gap-4">
        {isLoading && <div className="surface-card p-8 text-center text-slate-400">Loading tickets…</div>}
        {tickets?.map((t) => (
          <div key={t._id} className="surface-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-brand-700">{t.ticketNumber}</span>
                <StatusBadge status={t.status} />
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">{t.priority}</span>
                {t.awb && <span className="font-mono text-xs text-slate-500">AWB: {t.awb}</span>}
              </div>
              <h3 className="mt-1.5 text-sm font-bold text-brand-950">{t.subject}</h3>
              <p className="mt-0.5 text-xs text-slate-600">{t.description}</p>
              <p className="mt-1 text-[11px] text-slate-400">
                {t.organizationId?.name || '—'} • {formatStatusLabel(t.category)} • {formatDateTime(t.createdAt)}
              </p>
            </div>
            <div className="w-40 shrink-0">
              <CustomSelect
                size="sm"
                ariaLabel="Ticket status"
                value={t.status}
                onChange={(status) => updateStatus.mutate({ id: t._id, status })}
                options={[
                  { value: 'open', label: 'Open', dotClass: 'bg-amber-500' },
                  { value: 'in_progress', label: 'In Progress', dotClass: 'bg-sky-500' },
                  { value: 'resolved', label: 'Resolved', dotClass: 'bg-emerald-500' },
                  { value: 'closed', label: 'Closed', dotClass: 'bg-slate-400' },
                ]}
              />
            </div>
          </div>
        ))}
        {!isLoading && (!tickets || tickets.length === 0) && (
          <div className="surface-card p-10 text-center text-sm text-slate-500">
            No support tickets open right now.
          </div>
        )}
      </div>

      {showNew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-brand-950">Create Support Ticket</h3>
              <button type="button" onClick={() => setShowNew(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form noValidate onSubmit={submitNew} className="space-y-4">
              <div>
                <label className="label-text">Organization <RequiredMark /></label>
                <CustomSelect
                  ariaLabel="Ticket organization"
                  hasError={Boolean(errs.organizationId)}
                  placeholder="Select workspace…"
                  value={form.organizationId}
                  onChange={(organizationId) => {
                    setForm({ ...form, organizationId });
                    setErrs((p) => ({ ...p, organizationId: undefined }));
                  }}
                  options={(orgs ?? []).map((o) => ({ value: o._id, label: o.name }))}
                />
                <FieldError message={errs.organizationId} />
              </div>
              <div>
                <label className="label-text">Subject <RequiredMark /></label>
                <input className={`input-field ${errs.subject ? 'border-rose-400 ring-4 ring-rose-500/10' : ''}`} value={form.subject} onChange={(e) => { setForm({ ...form, subject: e.target.value }); setErrs((p) => ({ ...p, subject: undefined })); }} />
                <FieldError message={errs.subject} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <CustomSelect
                  ariaLabel="Ticket category"
                  value={form.category}
                  onChange={(category) => setForm({ ...form, category })}
                  options={[
                    { value: 'delivery_delay', label: 'Delivery Delay' },
                    { value: 'ndr_issue', label: 'NDR Issue' },
                    { value: 'billing', label: 'Billing' },
                    { value: 'cod_payout', label: 'COD Payout' },
                    { value: 'technical', label: 'Technical' },
                  ]}
                />
                <CustomSelect
                  ariaLabel="Ticket priority"
                  value={form.priority}
                  onChange={(priority) => setForm({ ...form, priority })}
                  options={[
                    { value: 'low', label: 'Low', dotClass: 'bg-slate-400' },
                    { value: 'medium', label: 'Medium', dotClass: 'bg-brand-500' },
                    { value: 'high', label: 'High', dotClass: 'bg-amber-500' },
                    { value: 'urgent', label: 'Urgent', dotClass: 'bg-rose-500' },
                  ]}
                />
                <input className="input-field font-mono" placeholder="AWB (opt)" value={form.awb} onChange={(e) => setForm({ ...form, awb: e.target.value })} />
              </div>
              <div>
                <label className="label-text">Description <RequiredMark /></label>
                <textarea rows={3} className={`input-field ${errs.description ? 'border-rose-400 ring-4 ring-rose-500/10' : ''}`} value={form.description} onChange={(e) => { setForm({ ...form, description: e.target.value }); setErrs((p) => ({ ...p, description: undefined })); }} />
                <FieldError message={errs.description} />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowNew(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={createTicket.isPending} className="btn-primary">Create Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
