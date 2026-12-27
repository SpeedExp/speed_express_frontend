'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, Printer, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrency, formatDate } from '@/lib/utils';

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
  const [search, setSearch] = useState('');

  const { data: shipments, isLoading } = useQuery({
    queryKey: ['shipments', search],
    queryFn: async () => {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      return (await api.get<ShipmentItem[]>(`/shipments${qs}`)).data;
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-brand-950">Shipments &amp; AWBs</h2>
        <p className="text-xs text-slate-500">
          Track live scans, open customer tracking links, and print thermal shipping labels.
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
          <table className="w-full min-w-[760px] text-left text-sm">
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
              {shipments?.map((s) => (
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
              ))}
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
    </div>
  );
}
