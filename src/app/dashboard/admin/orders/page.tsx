'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Eye, Search, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { downloadCsv } from '@/lib/csv';
import { formatCurrency, formatDateTime, formatWeight } from '@/lib/utils';

interface AdminOrder {
  _id: string;
  orderNumber: string;
  status: string;
  paymentMode: 'prepaid' | 'cod';
  orderValue: number;
  codAmount: number;
  channel: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    addressLine1: string;
    city: string;
    state: string;
    pincode: string;
  };
  packageDetails: {
    weightGrams: number;
    lengthCm: number;
    breadthCm: number;
    heightCm: number;
    chargedWeightGrams: number;
  };
  items: Array<{ name: string; quantity: number; unitPrice: number }>;
  organizationId?: { name: string; slug: string };
  createdBy?: { name: string; email: string };
  shipmentId?: { awb: string; status: string; serviceName: string; totalCharge: number } | null;
  createdAt: string;
}

export default function AdminOrdersPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [selected, setSelected] = useState<AdminOrder | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', search, status, paymentMode],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (paymentMode) params.set('paymentMode', paymentMode);
      const res = await api.get<AdminOrder[]>(`/admin/orders?${params.toString()}`);
      return res;
    },
  });

  const orders = data?.data ?? [];
  const meta = data?.meta as { total?: number; summary?: { totalOrderValue?: number; totalCodValue?: number; byStatus?: Record<string, number> } } | undefined;

  const exportCsv = () => {
    downloadCsv(
      `speed-express-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Order #', 'Organization', 'Created By', 'Customer', 'City', 'Pincode', 'Mode', 'Order Value', 'COD', 'Status', 'AWB', 'Date'],
      orders.map((o) => [
        o.orderNumber,
        o.organizationId?.name || '',
        o.createdBy?.email || '',
        o.customer.name,
        o.customer.city,
        o.customer.pincode,
        o.paymentMode,
        o.orderValue,
        o.codAmount,
        o.status,
        o.shipmentId?.awb || '',
        o.createdAt,
      ]),
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-brand-950">All Orders Received</h2>
          <p className="text-xs text-slate-500">
            Cross-tenant master view of every order received across all sellers and users.
          </p>
        </div>
        <button type="button" onClick={exportCsv} disabled={orders.length === 0} className="btn-secondary text-xs">
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Orders Found</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-950">{meta?.total ?? orders.length}</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Total Order Value</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-950">
            {formatCurrency(meta?.summary?.totalOrderValue ?? 0)}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">COD Value</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-700">
            {formatCurrency(meta?.summary?.totalCodValue ?? 0)}
          </p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Ready to Ship</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-600">
            {meta?.summary?.byStatus?.ready_to_ship ?? 0}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="surface-card grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, city, pincode…"
            className="input-field pl-10"
          />
        </div>
        <select className="input-field" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="ready_to_ship">Ready to Ship</option>
          <option value="booked">Booked</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select className="input-field" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
          <option value="">All Modes</option>
          <option value="prepaid">Prepaid</option>
          <option value="cod">COD</option>
        </select>
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Order / Date</th>
                <th className="px-5 py-3">Business / User</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Value / Mode</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">AWB</th>
                <th className="px-5 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading all platform orders…
                  </td>
                </tr>
              )}
              {orders.map((o) => (
                <tr key={o._id} className="hover:bg-brand-50/30">
                  <td className="px-5 py-3.5">
                    <p className="font-mono text-xs font-bold text-brand-900">{o.orderNumber}</p>
                    <p className="text-[11px] text-slate-500">{formatDateTime(o.createdAt)}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-bold text-brand-950">{o.organizationId?.name || '—'}</p>
                    <p className="text-[11px] text-slate-500">{o.createdBy?.email || '—'}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-semibold text-slate-900">{o.customer.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {o.customer.city} ({o.customer.pincode})
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-bold text-brand-950">{formatCurrency(o.orderValue)}</p>
                    <StatusBadge status={o.paymentMode} className="mt-1 text-[10px]" />
                  </td>
                  <td className="px-5 py-3.5"><StatusBadge status={o.status} /></td>
                  <td className="px-5 py-3.5 font-mono text-xs text-brand-700">
                    {o.shipmentId?.awb || 'Not booked'}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelected(o)}
                      className="btn-secondary px-2.5 py-1.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-mono text-lg font-extrabold text-brand-950">{selected.orderNumber}</h3>
                <p className="text-xs text-slate-500">{selected.organizationId?.name} • {formatDateTime(selected.createdAt)}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-brand-50/50 p-4">
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-500">Status</p>
                  <StatusBadge status={selected.status} className="mt-1" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-500">Payment</p>
                  <p className="mt-1 font-bold text-brand-950">
                    {formatCurrency(selected.orderValue)} ({selected.paymentMode.toUpperCase()})
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-[11px] font-bold uppercase text-slate-500">Recipient</p>
                <p className="mt-1 font-bold text-slate-900">{selected.customer.name} ({selected.customer.phone})</p>
                <p className="text-xs text-slate-600">{selected.customer.addressLine1}</p>
                <p className="text-xs font-medium text-slate-700">
                  {selected.customer.city}, {selected.customer.state} — {selected.customer.pincode}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-[11px] font-bold uppercase text-slate-500">Package &amp; Items</p>
                <ul className="mt-1.5 space-y-1 text-xs">
                  {selected.items.map((item, i) => (
                    <li key={i} className="flex justify-between">
                      <span>{item.name} × {item.quantity}</span>
                      <span className="font-semibold">{formatCurrency(item.unitPrice)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-500">
                  Charged Weight: <strong>{formatWeight(selected.packageDetails.chargedWeightGrams)}</strong> •{' '}
                  {selected.packageDetails.lengthCm}×{selected.packageDetails.breadthCm}×{selected.packageDetails.heightCm} cm
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
