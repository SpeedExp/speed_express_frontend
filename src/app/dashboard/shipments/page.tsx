'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Ban, Boxes, ExternalLink, Eye, FileText, Printer, Search, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { BarcodeSvg } from '@/components/BarcodeSvg';
import { formatCurrency, formatDate, formatWeight } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

interface ShipmentItem {
  _id: string;
  awb: string;
  numberOfBoxes?: number;
  pieceAwbs?: string[];
  tags?: string[];
  orderNumber: string;
  courierName: string;
  serviceName: string;
  status: string;
  paymentMode: string;
  codAmount: number;
  shippingCharge: number;
  codCharge: number;
  gstAmount: number;
  totalCharge: number;
  chargedWeightGrams: number;
  currentLocation: string;
  pickupSnapshot: { label: string; city: string; pincode: string };
  deliverySnapshot: { name: string; phone?: string; addressLine1?: string; city: string; state?: string; pincode: string };
  estimatedDeliveryDate?: string;
  createdAt: string;
}

export default function ShipmentsPage() {
  const qc = useQueryClient();
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const [search, setSearch] = useState('');
  const [cancelTarget, setCancelTarget] = useState<ShipmentItem | null>(null);
  const [viewTarget, setViewTarget] = useState<ShipmentItem | null>(null);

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
          View bill summaries, multi-box piece barcodes (`-001`, `-002`…), tag barcodes, and print
          thermal shipping labels.
        </p>
      </div>

      <div className="surface-card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search AWB, box barcode (-001), tag #, or customer…"
            className="input-field pl-10"
          />
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">AWB / Boxes / Tag #</th>
                <th className="whitespace-nowrap px-5 py-3">Recipient</th>
                <th className="whitespace-nowrap px-5 py-3">Courier</th>
                <th className="whitespace-nowrap px-5 py-3">Status</th>
                <th className="whitespace-nowrap px-5 py-3">Current Hub</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Bill Amount</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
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
                const boxes = Math.max(1, s.numberOfBoxes ?? 1);
                return (
                  <tr key={s._id} className="hover:bg-brand-50/30">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-brand-700">{s.awb}</p>
                      <p className="text-xs text-slate-500">{s.orderNumber}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {boxes > 1 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            <Boxes className="h-3 w-3" /> {boxes} Boxes
                          </span>
                        )}
                        {s.tags?.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-brand-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-800"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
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
                      <p className="text-[10px] text-slate-400">
                        ETA {formatDate(s.estimatedDeliveryDate)}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-brand-950">
                      {formatCurrency(s.totalCharge)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setViewTarget(s)}
                          className="btn-secondary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs"
                          title="View bill & barcodes"
                        >
                          <Eye className="h-3.5 w-3.5 shrink-0" /> View
                        </button>
                        <Link
                          href={`/dashboard/shipments/${s.awb}/invoice`}
                          className="btn-secondary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs"
                          title="GST Tax Invoice"
                        >
                          <FileText className="h-3.5 w-3.5 shrink-0" /> Invoice
                        </Link>
                        <Link
                          href={`/dashboard/shipments/${s.awb}/label`}
                          className="btn-secondary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs"
                          title="Print shipping label(s)"
                        >
                          <Printer className="h-3.5 w-3.5 shrink-0" />{' '}
                          {boxes > 1 ? `Slips (${boxes})` : 'Label'}
                        </Link>
                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(s)}
                            className="btn-secondary h-8 w-8 shrink-0 border-rose-200 p-0 text-rose-600 hover:bg-rose-50"
                            title="Cancel shipment & refund wallet"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <Link
                          href={`/track?awb=${s.awb}`}
                          className="btn-ghost h-8 w-8 shrink-0 p-0"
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

      {/* View Shipment & Bill Summary Modal */}
      {viewTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-3 backdrop-blur-xs sm:p-4">
          <div className="light-scroll max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4">
              <div>
                <h3 className="font-mono text-lg font-extrabold text-brand-950">{viewTarget.awb}</h3>
                <p className="text-xs text-slate-500">
                  Order {viewTarget.orderNumber} • {viewTarget.serviceName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                className="rounded-lg p-1.5 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-sm">
              {/* Bill Summary */}
              <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-brand-800">
                  Bill Summary
                </p>
                <div className="mt-2 space-y-1.5 text-xs text-slate-700">
                  <div className="flex justify-between">
                    <span>Freight ({formatWeight(viewTarget.chargedWeightGrams)})</span>
                    <span className="font-semibold">{formatCurrency(viewTarget.shippingCharge)}</span>
                  </div>
                  {viewTarget.codCharge > 0 && (
                    <div className="flex justify-between">
                      <span>COD Handling Fee</span>
                      <span className="font-semibold">{formatCurrency(viewTarget.codCharge)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>GST (18%)</span>
                    <span className="font-semibold">{formatCurrency(viewTarget.gstAmount)}</span>
                  </div>
                  <div className="flex justify-between border-t border-brand-200 pt-2 text-base font-extrabold text-brand-950">
                    <span>Total Bill Amount</span>
                    <span>{formatCurrency(viewTarget.totalCharge)}</span>
                  </div>
                </div>
              </div>

              {/* Box Piece Barcodes */}
              <div className="rounded-2xl border border-slate-200 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Box Barcodes ({Math.max(1, viewTarget.numberOfBoxes ?? 1)}{' '}
                  {(viewTarget.numberOfBoxes ?? 1) === 1 ? 'Box' : 'Boxes'} • 1 Master Barcode)
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(viewTarget.pieceAwbs && viewTarget.pieceAwbs.length > 0
                    ? viewTarget.pieceAwbs
                    : [viewTarget.awb]
                  ).map((code, i) => (
                    <span
                      key={code}
                      className="rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 font-mono text-xs font-bold text-brand-900"
                    >
                      Box {i + 1}: {code}
                    </span>
                  ))}
                </div>
              </div>

              {/* Tag Number Barcodes */}
              {viewTarget.tags && viewTarget.tags.length > 0 && (
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Tag Number Barcodes
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {viewTarget.tags.map((tag) => (
                      <div
                        key={tag}
                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-center"
                      >
                        <p className="mb-1 font-mono text-xs font-black tracking-widest text-brand-950">
                          {tag}
                        </p>
                        <BarcodeSvg value={tag} height={32} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                <button type="button" onClick={() => setViewTarget(null)} className="btn-secondary">
                  Close
                </button>
                <Link
                  href={`/dashboard/shipments/${viewTarget.awb}/invoice`}
                  className="btn-secondary"
                >
                  <FileText className="h-4 w-4" /> Tax Invoice
                </Link>
                <Link
                  href={`/dashboard/shipments/${viewTarget.awb}/label`}
                  className="btn-primary"
                >
                  <Printer className="h-4 w-4" /> Print{' '}
                  {(viewTarget.numberOfBoxes ?? 1) > 1
                    ? `${viewTarget.numberOfBoxes} Box Slips`
                    : 'Label'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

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
