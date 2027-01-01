'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Edit3, ExternalLink, FileText, Printer, Search, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { CustomSelect, type SelectOption } from '@/components/CustomSelect';
import { formatCurrency, formatDate } from '@/lib/utils';

interface AdminShipment {
  _id: string;
  awb: string;
  numberOfBoxes?: number;
  orderNumber: string;
  serviceName: string;
  courierCode: string;
  status: string;
  totalCharge: number;
  currentLocation: string;
  organizationId?: { _id: string; name: string };
  deliverySnapshot: { name: string; city: string; pincode: string };
  createdAt: string;
}

const FILTER_STATUS_OPTIONS: Array<SelectOption<string>> = [
  { value: '', label: 'All Statuses', dotClass: 'bg-slate-300' },
  { value: 'booked', label: 'Booked', dotClass: 'bg-brand-600' },
  { value: 'picked_up', label: 'Picked Up', dotClass: 'bg-indigo-500' },
  { value: 'in_transit', label: 'In Transit', dotClass: 'bg-cyanbrand-500' },
  { value: 'out_for_delivery', label: 'Out for Delivery', dotClass: 'bg-amber-500' },
  { value: 'delivered', label: 'Delivered', dotClass: 'bg-emerald-500' },
  { value: 'ndr', label: 'NDR', dotClass: 'bg-orange-500' },
  { value: 'rto_initiated', label: 'RTO Initiated', dotClass: 'bg-rose-400' },
  { value: 'cancelled', label: 'Cancelled', dotClass: 'bg-rose-600' },
];

const NEXT_STATUS_OPTIONS: Array<SelectOption<string>> = [
  { value: 'pickup_scheduled', label: 'Pickup Scheduled', dotClass: 'bg-slate-400' },
  { value: 'picked_up', label: 'Picked Up', dotClass: 'bg-indigo-500' },
  { value: 'in_transit', label: 'In Transit', dotClass: 'bg-cyanbrand-500' },
  { value: 'out_for_delivery', label: 'Out for Delivery', dotClass: 'bg-amber-500' },
  { value: 'delivered', label: 'Delivered', dotClass: 'bg-emerald-500' },
  { value: 'ndr', label: 'NDR (Failed Attempt)', dotClass: 'bg-orange-500' },
  { value: 'rto_initiated', label: 'RTO Initiated', dotClass: 'bg-rose-400' },
  { value: 'rto_delivered', label: 'RTO Delivered', dotClass: 'bg-rose-500' },
  { value: 'cancelled', label: 'Cancelled (Auto-Refund)', dotClass: 'bg-rose-600' },
];

export default function AdminShipmentsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState<AdminShipment | null>(null);
  const [nextStatus, setNextStatus] = useState('in_transit');
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-shipments', search, statusFilter],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (statusFilter) qs.set('status', statusFilter);
      return (await api.get<AdminShipment[]>(`/admin/shipments?${qs.toString()}`)).data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async () => {
      if (!editing || !editing.organizationId?._id) throw new Error('Missing organization');
      return api.post(`/admin/shipments/${editing._id}/status`, {
        organizationId: editing.organizationId._id,
        status: nextStatus,
        location: location.trim(),
        description: note.trim() || 'Updated by Super Admin',
      });
    },
    onSuccess: () => {
      toast.success('Shipment status updated and event logged!');
      setEditing(null);
      setLocation('');
      setNote('');
      qc.invalidateQueries({ queryKey: ['admin-shipments'] });
      qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Status transition rejected'),
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-brand-950">All Shipments &amp; Status Control</h2>
        <p className="text-xs text-slate-500">
          Monitor every AWB across tenants and push state-machine-validated status updates.
        </p>
      </div>

      <div className="surface-card grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search AWB, order number, or recipient…"
            className="input-field pl-10"
          />
        </div>
        <CustomSelect
          ariaLabel="Filter shipments by status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={FILTER_STATUS_OPTIONS}
        />
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">AWB / Order</th>
                <th className="whitespace-nowrap px-5 py-3">Business</th>
                <th className="whitespace-nowrap px-5 py-3">Courier</th>
                <th className="whitespace-nowrap px-5 py-3">Status</th>
                <th className="whitespace-nowrap px-5 py-3">Hub</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Bill Amount</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-400">Loading shipments…</td></tr>
              )}
              {data?.map((s) => (
                <tr key={s._id} className="hover:bg-brand-50/30">
                  <td className="px-5 py-3.5">
                    <p className="font-mono text-xs font-bold text-brand-700">{s.awb}</p>
                    <p className="text-[11px] text-slate-500">{s.orderNumber} • {formatDate(s.createdAt)}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold text-brand-950">{s.organizationId?.name || '—'}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{s.serviceName}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={s.status} /></td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{s.currentLocation || '—'}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold text-brand-950">
                    {formatCurrency(s.totalCharge)}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                      <Link
                        href={`/dashboard/shipments/${s.awb}/invoice?admin=1`}
                        className="btn-secondary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs"
                        title="Download / Print Tax Invoice"
                      >
                        <FileText className="h-3.5 w-3.5 shrink-0" /> Invoice
                      </Link>
                      <Link
                        href={`/dashboard/shipments/${s.awb}/label?admin=1`}
                        className="btn-secondary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs"
                        title="Download / Print Shipping Label"
                      >
                        <Printer className="h-3.5 w-3.5 shrink-0" />{' '}
                        {(s.numberOfBoxes ?? 1) > 1 ? `Slips (${s.numberOfBoxes})` : 'Label'}
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(s);
                          setNextStatus('in_transit');
                          setLocation(s.currentLocation || '');
                        }}
                        className="btn-secondary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs"
                      >
                        <Edit3 className="h-3.5 w-3.5 shrink-0" /> Update
                      </button>
                      <Link href={`/track?awb=${s.awb}`} className="btn-ghost h-8 w-8 shrink-0 p-0" title="Live tracking">
                        <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-brand-950">Update Shipment Status</h3>
                <p className="font-mono text-xs text-brand-700">{editing.awb} (current: {editing.status})</p>
              </div>
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label-text">Next Lifecycle Status</label>
                <CustomSelect
                  ariaLabel="Next lifecycle status"
                  value={nextStatus}
                  onChange={setNextStatus}
                  options={NEXT_STATUS_OPTIONS}
                />
              </div>
              <div>
                <label className="label-text">Current Hub / Location</label>
                <input className="input-field" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Mumbai Air Hub" />
              </div>
              <div>
                <label className="label-text">Scan Note</label>
                <input className="input-field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason or scan comment" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button>
                <button type="button" disabled={updateStatus.isPending} onClick={() => updateStatus.mutate()} className="btn-primary">
                  {updateStatus.isPending ? 'Saving…' : 'Save Update'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
