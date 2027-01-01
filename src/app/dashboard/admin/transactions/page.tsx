'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDownLeft, ArrowUpRight, Download, Plus, Search, X } from 'lucide-react';
import { api } from '@/lib/api';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CustomSelect } from '@/components/CustomSelect';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { downloadCsv } from '@/lib/csv';
import { userHasAdminPermission } from '@/lib/permissions';
import { inputErrorClass } from '@/lib/validation';
import { formatCurrency, formatDateTime, formatStatusLabel } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

interface AdminTx {
  _id: string;
  type: 'credit' | 'debit';
  category: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  referenceId?: string;
  organizationId?: { _id: string; name: string };
  createdBy?: { name: string; email: string } | null;
  createdAt: string;
}

interface AdminOrg {
  _id: string;
  name: string;
  walletBalance: number;
}

export default function AdminTransactionsPage() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const canAdjustWallet = userHasAdminPermission(user, 'admin:wallet_adjust');
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [orgFilter, setOrgFilter] = useState('');

  const [showAdjust, setShowAdjust] = useState(false);
  const [confirmAdjust, setConfirmAdjust] = useState(false);
  const [adj, setAdj] = useState({ organizationId: '', type: 'credit' as 'credit' | 'debit', amount: '', reason: '' });
  const [adjErrors, setAdjErrors] = useState<{ organizationId?: string; amount?: string; reason?: string }>({});

  const { data: orgs } = useQuery({
    queryKey: ['admin-orgs'],
    queryFn: async () => (await api.get<{ items: AdminOrg[] }>('/admin/organizations')).data.items,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-transactions', search, type, category, orgFilter],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (type) qs.set('type', type);
      if (category) qs.set('category', category);
      if (orgFilter) qs.set('organizationId', orgFilter);
      return api.get<AdminTx[]>(`/admin/transactions?${qs.toString()}`);
    },
  });

  const txs = data?.data ?? [];
  const summary = (data?.meta as { summary?: { totalCredits: number; totalDebits: number; netFlow: number; totalAdminAdjustments: number } } | undefined)?.summary;

  const adjustMutation = useMutation({
    mutationFn: async () =>
      api.post('/admin/transactions/adjust', {
        organizationId: adj.organizationId,
        type: adj.type,
        amount: Number(adj.amount),
        reason: adj.reason.trim(),
      }),
    onSuccess: () => {
      toast.success(`Wallet ${adj.type} posted to immutable ledger!`);
      setConfirmAdjust(false);
      setShowAdjust(false);
      setAdj({ organizationId: '', type: 'credit', amount: '', reason: '' });
      qc.invalidateQueries({ queryKey: ['admin-transactions'] });
      qc.invalidateQueries({ queryKey: ['admin-orgs'] });
      qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Adjustment failed'),
  });

  const validateAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof adjErrors = {};
    if (!adj.organizationId) errs.organizationId = 'Select an organization';
    if (!Number(adj.amount) || Number(adj.amount) < 1) errs.amount = 'Enter amount >= ₹1';
    if (adj.reason.trim().length < 4) errs.reason = 'Mandatory reason (min 4 chars)';
    setAdjErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setConfirmAdjust(true);
  };

  const exportCsv = () => {
    downloadCsv(
      `speed-express-transactions-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Organization', 'User', 'Type', 'Category', 'Amount', 'Balance Before', 'Balance After', 'Description', 'Reference'],
      txs.map((t) => [
        t.createdAt,
        t.organizationId?.name || '',
        t.createdBy?.email || '',
        t.type,
        t.category,
        t.amount,
        t.balanceBefore,
        t.balanceAfter,
        t.description,
        t.referenceId || '',
      ]),
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-brand-950">Per-User &amp; Org Transaction Logs</h2>
          <p className="text-xs text-slate-500">
            Complete immutable financial ledger with manual credit/debit wallet adjustments &amp; CSV export.
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={exportCsv} disabled={txs.length === 0} className="btn-secondary text-xs">
            <Download className="h-4 w-4" /> Export CSV
          </button>
          {canAdjustWallet && (
            <button type="button" onClick={() => setShowAdjust(true)} className="btn-primary text-xs">
              <Plus className="h-4 w-4" /> Manual Adjust
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Total Credits</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{formatCurrency(summary?.totalCredits ?? 0)}</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Total Debits</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-600">{formatCurrency(summary?.totalDebits ?? 0)}</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Net Cashflow</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-950">{formatCurrency(summary?.netFlow ?? 0)}</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Admin Adjustments</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-700">{formatCurrency(summary?.totalAdminAdjustments ?? 0)}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="surface-card grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search desc or ref…" className="input-field pl-10" />
        </div>
        <CustomSelect
          ariaLabel="Filter by organization"
          value={orgFilter}
          onChange={setOrgFilter}
          options={[
            { value: '', label: 'All Organizations' },
            ...(orgs ?? []).map((o) => ({ value: o._id, label: o.name })),
          ]}
        />
        <CustomSelect
          ariaLabel="Filter by transaction type"
          value={type}
          onChange={setType}
          options={[
            { value: '', label: 'Credit & Debit', dotClass: 'bg-slate-400' },
            { value: 'credit', label: 'Credits Only', dotClass: 'bg-emerald-500' },
            { value: 'debit', label: 'Debits Only', dotClass: 'bg-rose-500' },
          ]}
        />
        <CustomSelect
          ariaLabel="Filter by category"
          value={category}
          onChange={setCategory}
          options={[
            { value: '', label: 'All Categories' },
            { value: 'recharge', label: 'Recharge' },
            { value: 'shipment_charge', label: 'Shipment Charge' },
            { value: 'shipment_refund', label: 'Shipment Refund' },
            { value: 'cod_remittance', label: 'COD Remittance' },
            { value: 'admin_adjustment', label: 'Admin Adjustment' },
          ]}
        />
      </div>

      {/* Ledger Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Organization / User</th>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">Loading ledger…</td></tr>
              )}
              {txs.map((tx) => (
                <tr key={tx._id} className="hover:bg-brand-50/30">
                  <td className="px-5 py-3.5 text-xs text-slate-500">{formatDateTime(tx.createdAt)}</td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-bold text-brand-950">{tx.organizationId?.name || '—'}</p>
                    <p className="text-[11px] text-slate-500">{tx.createdBy?.email || 'system'}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${tx.type === 'credit' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        {tx.type === 'credit' ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                      </span>
                      <span className="text-xs font-medium text-slate-900">{tx.description}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{formatStatusLabel(tx.category)}</td>
                  <td className={`px-5 py-3.5 text-right text-xs font-extrabold ${tx.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </td>
                  <td className="px-5 py-3.5 text-right text-xs font-bold text-brand-950">{formatCurrency(tx.balanceAfter)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjust Modal */}
      {showAdjust && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-brand-950">Manual Wallet Adjustment</h3>
              <button type="button" onClick={() => setShowAdjust(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form noValidate onSubmit={validateAdjust} className="space-y-4">
              <div>
                <label className="label-text">Organization <RequiredMark /></label>
                <CustomSelect
                  ariaLabel="Adjustment organization"
                  hasError={Boolean(adjErrors.organizationId)}
                  placeholder="Select workspace…"
                  value={adj.organizationId}
                  onChange={(organizationId) => {
                    setAdj({ ...adj, organizationId });
                    setAdjErrors((p) => ({ ...p, organizationId: undefined }));
                  }}
                  options={(orgs ?? []).map((o) => ({
                    value: o._id,
                    label: o.name,
                    description: `Balance: ${formatCurrency(o.walletBalance)}`,
                  }))}
                />
                <FieldError message={adjErrors.organizationId} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-text">Entry Type</label>
                  <CustomSelect<'credit' | 'debit'>
                    ariaLabel="Adjustment entry type"
                    value={adj.type}
                    onChange={(val) => setAdj({ ...adj, type: val })}
                    options={[
                      { value: 'credit', label: 'Credit (+ Add)', dotClass: 'bg-emerald-500' },
                      { value: 'debit', label: 'Debit (- Deduct)', dotClass: 'bg-rose-500' },
                    ]}
                  />
                </div>
                <div>
                  <label className="label-text">Amount (₹) <RequiredMark /></label>
                  <input type="number" min={1} className={`input-field ${inputErrorClass(adjErrors.amount)}`} value={adj.amount} onChange={(e) => { setAdj({ ...adj, amount: e.target.value }); setAdjErrors((p) => ({ ...p, amount: undefined })); }} />
                  <FieldError message={adjErrors.amount} />
                </div>
              </div>
              <div>
                <label className="label-text">Audit Reason <RequiredMark /></label>
                <textarea rows={2} className={`input-field ${inputErrorClass(adjErrors.reason)}`} placeholder="e.g. Weight dispute refund or manual bank transfer received" value={adj.reason} onChange={(e) => { setAdj({ ...adj, reason: e.target.value }); setAdjErrors((p) => ({ ...p, reason: undefined })); }} />
                <FieldError message={adjErrors.reason} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAdjust(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Review &amp; Post</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmAdjust}
        title={`Confirm ${adj.type.toUpperCase()} of ${formatCurrency(Number(adj.amount || 0))}?`}
        description={`This creates a permanent immutable ledger entry with reason: "${adj.reason}".`}
        confirmLabel="Post Adjustment"
        variant={adj.type === 'debit' ? 'danger' : 'primary'}
        loading={adjustMutation.isPending}
        onConfirm={() => adjustMutation.mutate()}
        onClose={() => setConfirmAdjust(false)}
      />
    </div>
  );
}
