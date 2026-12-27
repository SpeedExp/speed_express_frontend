'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Ban, ExternalLink, Printer, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

interface ShipmentItem {
  _id: string;
  awb: string;
  orderNumber: string;
  courierName: string;
  serviceName: string;
  status: string;
  paymentMode: string;
  totalCharge: number;
  currentLocation: string;
  deliverySnapshot: { name: string; city: string; pincode: string };
  estimatedDeliveryDate?: string;
  createdAt: string;
}

export default function ShipmentsPage() {
  const qc = useQueryClient();
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const [search, setSearch] = useState('');
  const [cancelTarget, setCancelTarget] = useState<ShipmentItem | null>(null);

  const { data: shipments, isLoading } = useQuery({
    queryKey: ['shipments', search],
    queryFn: async () => {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      return (await api.get<ShipmentItem[]>(`/shipments${qs}`)).data;
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (shipmentId: string) => api.post(`/shipments/${shipmentId}/cancel`),
    onSuccess: () => {
      toast.success('Shipment cancelled and shipping charge refunded to wallet');
      setCancelTarget(null);
      qc.invalidateQueries({ queryKey: ['shipments'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['wallet-summary'] });
      qc.invalidateQueries({ queryKey: ['wallet-transactions'] });
      fetchMe();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Cancellation failed'),
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-brand-950">Shipments &amp; AWBs</h2>
        <p className="text-xs text-slate-500">
          Track live scans, open customer tracking links, cancel before pickup, and print thermal shipping labels.
        </p>
      </div>

      <div className="surface-card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search AWB, order number, or customer…"
            className="input-field pl-10"
          />
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">AWB / Order</th>
                <th className="px-5 py-3">Recipient</th>
                <th className="px-5 py-3">Courier</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Current Hub</th>
                <th className="px-5 py-3 text-right">Charge</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading shipments…
                  </td>
                </tr>
              )}
              {shipments?.map((s) => {
                const canCancel = s.status === 'booked' || s.status === 'pickup_scheduled';
                return (
                  <tr key={s._id} className="hover:bg-brand-50/30">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-brand-700">{s.awb}</p>
                      <p className="text-xs text-slate-500">{s.orderNumber}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{s.deliverySnapshot.name}</p>
                      <p className="text-xs text-slate-500">
                        {s.deliverySnapshot.city} ({s.deliverySnapshot.pincode})
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{s.serviceName}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {s.currentLocation || '—'}
                      <p className="text-[10px] text-slate-400">ETA {formatDate(s.estimatedDeliveryDate)}</p>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-brand-950">
                      {formatCurrency(s.totalCharge)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/dashboard/shipments/${s.awb}/label`}
                          className="btn-secondary px-2.5 py-1.5 text-xs"
                          title="Print shipping label"
                        >
                          <Printer className="h-3.5 w-3.5" /> Label
                        </Link>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(s)}
                            className="btn-secondary border-rose-200 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
                            title="Cancel shipment & refund wallet"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <Link
                          href={`/track?awb=${s.awb}`}
                          className="btn-ghost px-2.5 py-1.5 text-xs"
                          title="Live tracking"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!isLoading && (!shipments || shipments.length === 0) && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    No shipments booked yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel shipment ${cancelTarget?.awb ?? ''}?`}
        description={`This will cancel the courier booking and automatically refund ${formatCurrency(cancelTarget?.totalCharge ?? 0)} back to your Speed Express wallet.`}
        confirmLabel="Cancel & Refund"
        variant="danger"
        loading={cancelMutation.isPending}
        onConfirm={() => {
          if (cancelTarget) cancelMutation.mutate(cancelTarget._id);
        }}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  );
}
