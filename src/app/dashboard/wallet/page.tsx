'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowDownLeft, ArrowUpRight, FileText, Plus, ShieldCheck, Wallet } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CustomSelect } from '@/components/CustomSelect';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { inputErrorClass } from '@/lib/validation';
import { formatCurrency, formatDate, formatDateTime, formatStatusLabel } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

interface WalletSummary {
  balance: number;
  ledgerComputedBalance: number;
  totalCredited: number;
  totalDebited: number;
  codRemitted: number;
  shippingSpend: number;
}

interface WalletTx {
  _id: string;
  type: 'credit' | 'debit';
  category: string;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt: string;
}

interface Invoice {
  _id: string;
  invoiceNumber: string;
  totalAmount: number;
  shipmentCount: number;
  status: string;
  createdAt: string;
}

export default function WalletPage() {
  const qc = useQueryClient();
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const [amount, setAmount] = useState('2000');
  const [amountError, setAmountError] = useState('');
  const [method, setMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [confirmRecharge, setConfirmRecharge] = useState(false);

  const { data: summary } = useQuery({
    queryKey: ['wallet-summary'],
    queryFn: async () => (await api.get<WalletSummary>('/wallet/summary')).data,
  });

  const { data: transactions } = useQuery({
    queryKey: ['wallet-transactions'],
    queryFn: async () => (await api.get<WalletTx[]>('/wallet/transactions')).data,
  });

  const { data: invoices } = useQuery({
    queryKey: ['invoices'],
    queryFn: async () => (await api.get<{ items: Invoice[] }>('/wallet/invoices')).data.items,
  });

  const rechargeMutation = useMutation({
    mutationFn: async () =>
      api.post('/wallet/recharge', {
        amount: Number(amount),
        paymentMethod: method,
        idempotencyKey: `ui-recharge-${Date.now()}`,
      }),
    onSuccess: () => {
      toast.success(`${formatCurrency(Number(amount))} added to your Speed Express wallet!`);
      setConfirmRecharge(false);
      qc.invalidateQueries({ queryKey: ['wallet-summary'] });
      qc.invalidateQueries({ queryKey: ['wallet-transactions'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      fetchMe();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Recharge failed'),
  });

  const openRechargeConfirm = () => {
    const numeric = Number(amount);
    if (!amount.trim() || Number.isNaN(numeric)) {
      setAmountError('Recharge amount is required');
      return;
    }
    if (numeric < 100) {
      setAmountError('Minimum recharge amount is ₹100');
      return;
    }
    if (numeric > 500000) {
      setAmountError('Maximum single recharge is ₹5,00,000');
      return;
    }
    setAmountError('');
    setConfirmRecharge(true);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-brand-950">Wallet, Ledger &amp; Invoices</h2>
        <p className="text-xs text-slate-500">
          Immutable transaction ledger with idempotency keys preventing duplicate debits or credits.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-gradient-to-br from-brand-950 to-brand-700 p-5 text-white shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold text-cyanbrand-400">
            <Wallet className="h-4 w-4" /> Available Balance
          </div>
          <p className="mt-2 text-3xl font-extrabold">{formatCurrency(summary?.balance ?? 0)}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Ledger Reconciled
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold text-slate-500">Total Recharged</p>
          <p className="mt-2 text-2xl font-extrabold text-brand-950">
            {formatCurrency(summary?.totalCredited ?? 0)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold text-slate-500">Shipping Spend</p>
          <p className="mt-2 text-2xl font-extrabold text-brand-950">
            {formatCurrency(summary?.shippingSpend ?? 0)}
          </p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold text-slate-500">COD Remitted</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">
            {formatCurrency(summary?.codRemitted ?? 0)}
          </p>
        </div>
      </div>

      {/* Quick Recharge */}
      <div className="surface-card p-6">
        <h3 className="text-base font-bold text-brand-950">Quick Wallet Recharge (Sandbox)</h3>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1">
            <label className="label-text">
              Amount (₹) <RequiredMark />
            </label>
            <input
              type="number"
              min={100}
              max={500000}
              className={`input-field ${inputErrorClass(amountError)}`}
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                if (amountError) setAmountError('');
              }}
            />
            <FieldError message={amountError} />
          </div>
          <div className="sm:pt-6 flex gap-1.5">
            {['1000', '2500', '5000'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setAmount(preset);
                  setAmountError('');
                }}
                className="btn-secondary px-3 py-2.5 text-xs"
              >
                +₹{preset}
              </button>
            ))}
          </div>
          <div className="sm:w-52">
            <label className="label-text">Method</label>
            <CustomSelect<'upi' | 'card' | 'netbanking'>
              ariaLabel="Payment method"
              value={method}
              onChange={setMethod}
              options={[
                { value: 'upi', label: 'UPI Instant', dotClass: 'bg-emerald-500', description: 'Zero fee • instant' },
                { value: 'card', label: 'Debit / Credit Card', dotClass: 'bg-brand-500', description: 'Visa, Mastercard, RuPay' },
                { value: 'netbanking', label: 'Net Banking', dotClass: 'bg-sky-500', description: 'All major Indian banks' },
              ]}
            />
          </div>
          <div className="sm:pt-6">
            <button
              type="button"
              disabled={rechargeMutation.isPending}
              onClick={openRechargeConfirm}
              className="btn-primary w-full py-2.5 sm:w-auto"
            >
              <Plus className="h-4 w-4" /> Add Money
            </button>
          </div>
        </div>
      </div>

      {/* Immutable Ledger Table */}
      <div className="surface-card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-brand-950">Transaction Ledger</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Description</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions?.map((tx) => (
                <tr key={tx._id} className="hover:bg-brand-50/30">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                          tx.type === 'credit'
                            ? 'bg-emerald-50 text-emerald-600'
                            : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {tx.type === 'credit' ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <span className="font-medium text-slate-900">{tx.description}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {formatStatusLabel(tx.category)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    {formatDateTime(tx.createdAt)}
                  </td>
                  <td
                    className={`px-5 py-3.5 text-right font-bold ${
                      tx.type === 'credit' ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {tx.type === 'credit' ? '+' : '-'}
                    {formatCurrency(tx.amount)}
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-brand-950">
                    {formatCurrency(tx.balanceAfter)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* GST Invoices */}
      <div className="surface-card p-5">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-brand-950">
          <FileText className="h-4 w-4 text-brand-600" /> Monthly GST Invoices
        </h3>
        <div className="space-y-2.5">
          {invoices?.map((inv) => (
            <div key={inv._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm">
              <div>
                <p className="font-mono font-bold text-brand-900">{inv.invoiceNumber}</p>
                <p className="text-xs text-slate-500">
                  {inv.shipmentCount} shipments • Issued {formatDate(inv.createdAt)}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={inv.status} />
                <span className="font-bold text-brand-950">{formatCurrency(inv.totalAmount)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={confirmRecharge}
        title="Confirm wallet recharge"
        description={`Add ${formatCurrency(Number(amount || 0))} to your Speed Express wallet via ${method.toUpperCase()}? (Sandbox ledger entry)`}
        confirmLabel="Confirm Recharge"
        variant="primary"
        loading={rechargeMutation.isPending}
        onConfirm={() => rechargeMutation.mutate()}
        onClose={() => setConfirmRecharge(false)}
      />
    </div>
  );
}
