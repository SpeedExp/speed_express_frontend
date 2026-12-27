'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import { api } from '@/lib/api';
import { BrandLogo } from '@/components/BrandLogo';
import { formatCurrency, formatDate, formatWeight } from '@/lib/utils';

interface ShipmentDetail {
  shipment: {
    awb: string;
    orderNumber: string;
    courierName: string;
    serviceName: string;
    paymentMode: string;
    codAmount: number;
    chargedWeightGrams: number;
    createdAt: string;
    pickupSnapshot: {
      label: string;
      contactName: string;
      phone: string;
      addressLine1: string;
      city: string;
      state: string;
      pincode: string;
    };
    deliverySnapshot: {
      name: string;
      phone: string;
      addressLine1: string;
      addressLine2?: string;
      city: string;
      state: string;
      pincode: string;
    };
  };
}

export default function ShippingLabelPage() {
  const params = useParams<{ awb: string }>();
  const awb = params.awb;

  const { data, isLoading } = useQuery({
    queryKey: ['shipment-label', awb],
    queryFn: async () => (await api.get<ShipmentDetail>(`/shipments/${awb}`)).data,
  });

  if (isLoading || !data) {
    return <div className="p-8 text-center text-sm text-slate-500">Generating shipping label…</div>;
  }

  const s = data.shipment;

  return (
    <div className="space-y-4">
      <div className="no-print flex items-center justify-between">
        <Link href="/dashboard/shipments" className="btn-secondary py-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Shipments
        </Link>
        <button type="button" onClick={() => window.print()} className="btn-primary py-2 text-xs">
          <Printer className="h-4 w-4" /> Print 4×6 Label
        </button>
      </div>

      <div className="mx-auto max-w-[440px] rounded-2xl border-2 border-brand-950 bg-white p-6 text-slate-900 shadow-lg">
        <div className="flex items-center justify-between border-b-2 border-brand-950 pb-4">
          <BrandLogo variant="light" height={30} />
          <div className="text-right">
            <span className="rounded bg-brand-950 px-2.5 py-1 text-xs font-extrabold uppercase text-white">
              {s.paymentMode === 'cod' ? `COD ${formatCurrency(s.codAmount)}` : 'PREPAID'}
            </span>
          </div>
        </div>

        <div className="border-b-2 border-dashed border-slate-300 py-4 text-center">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            {s.serviceName}
          </p>
          {/* Styled barcode visual representation */}
          <div className="mx-auto my-2 flex h-16 max-w-[280px] items-stretch justify-center gap-[2px]">
            {Array.from({ length: 42 }).map((_, i) => (
              <span
                key={i}
                className="bg-slate-950"
                style={{ width: i % 5 === 0 ? '4px' : i % 3 === 0 ? '2px' : '1px' }}
              />
            ))}
          </div>
          <p className="font-mono text-xl font-black tracking-[0.2em] text-brand-950">{s.awb}</p>
        </div>

        <div className="border-b-2 border-brand-950 py-4">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Deliver To</p>
          <p className="mt-1 text-base font-extrabold text-slate-950">{s.deliverySnapshot.name}</p>
          <p className="text-xs text-slate-700">{s.deliverySnapshot.addressLine1}</p>
          {s.deliverySnapshot.addressLine2 && (
            <p className="text-xs text-slate-700">{s.deliverySnapshot.addressLine2}</p>
          )}
          <p className="mt-1 text-sm font-bold text-brand-950">
            {s.deliverySnapshot.city}, {s.deliverySnapshot.state} — {s.deliverySnapshot.pincode}
          </p>
          <p className="text-xs font-medium text-slate-600">Ph: {s.deliverySnapshot.phone}</p>
        </div>

        <div className="grid grid-cols-2 gap-4 py-4 text-xs">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Ship From</p>
            <p className="mt-0.5 font-bold">{s.pickupSnapshot.label}</p>
            <p className="text-slate-600">
              {s.pickupSnapshot.city} — {s.pickupSnapshot.pincode}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Details</p>
            <p className="mt-0.5 font-bold">Order: {s.orderNumber}</p>
            <p className="text-slate-600">Weight: {formatWeight(s.chargedWeightGrams)}</p>
            <p className="text-slate-600">Date: {formatDate(s.createdAt)}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
