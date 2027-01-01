'use client';

import React from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, FileText, Printer } from 'lucide-react';
import { api } from '@/lib/api';
import { BrandLogo } from '@/components/BrandLogo';
import { BarcodeSvg } from '@/components/BarcodeSvg';
import { formatCurrency } from '@/lib/utils';

interface ShipmentDetail {
  shipment: {
    awb: string;
    numberOfBoxes?: number;
    pieceAwbs?: string[];
    tags?: string[];
    invoiceNumber?: string;
    invoiceDate?: string;
    mode?: 'air' | 'surface';
    originHubCode?: string;
    destHubCode?: string;
    routingCode?: string;
    serviceBadge?: string;
    eWayBillNumber?: string;
    orderNumber: string;
    courierCode: string;
    courierName: string;
    serviceName: string;
    courierCategory?: string;
    shipmentType?: string;
    paymentMode: string;
    codAmount: number;
    shippingCharge: number;
    codCharge: number;
    gstAmount: number;
    totalCharge: number;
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
  order?: {
    orderValue?: number;
    notes?: string;
    tags?: string[];
    numberOfBoxes?: number;
    eWayBillNumber?: string;
    packageDetails?: {
      weightGrams: number;
      lengthCm: number;
      breadthCm: number;
      heightCm: number;
      chargedWeightGrams: number;
    };
    items?: Array<{ name: string; sku?: string; hsnCode?: string; quantity: number; unitPrice?: number }>;
  } | null;
  organization?: {
    name?: string;
    gstin?: string;
    supportPhone?: string;
    billing?: { legalName?: string; phone?: string };
  } | null;
}

function fmtShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d
    .toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    .replace(/\//g, '-');
}

function fmtBookedTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  const date = d
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    .toUpperCase();
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
  return `${date} ${time}`;
}

function renderPartnerMark(courierName: string, courierCode: string) {
  const key = `${courierCode} ${courierName}`.toLowerCase();
  if (key.includes('speed') && !key.includes('dtdc') && !key.includes('delhivery') && !key.includes('blue dart') && !key.includes('xpressbees')) {
    return <BrandLogo variant="light" height={28} />;
  }
  const colorClass = key.includes('dtdc')
    ? 'text-[#0b2e6f]'
    : key.includes('delhivery')
      ? 'text-slate-950'
      : key.includes('blue dart')
        ? 'text-[#0033a0]'
        : key.includes('xpressbees')
          ? 'text-amber-700'
          : 'text-brand-950';
  return (
    <div className="flex items-center gap-2">
      <span className={`text-2xl font-black uppercase tracking-tight ${colorClass}`}>
        {courierName}
      </span>
      {key.includes('dtdc') && <span className="h-2.5 w-2.5 bg-red-600" />}
    </div>
  );
}

export default function ShippingLabelPage() {
  const params = useParams<{ awb: string }>();
  const searchParams = useSearchParams();
  const isAdmin = searchParams.get('admin') === '1';
  const awb = params.awb;
  const endpoint = isAdmin ? `/admin/shipments/${awb}/detail` : `/shipments/${awb}`;
  const backHref = isAdmin ? '/dashboard/admin/shipments' : '/dashboard/shipments';
  const invoiceHref = `/dashboard/shipments/${awb}/invoice${isAdmin ? '?admin=1' : ''}`;

  const { data, isLoading } = useQuery({
    queryKey: ['shipment-label', awb, isAdmin],
    queryFn: async () => (await api.get<ShipmentDetail>(endpoint)).data,
  });

  if (isLoading || !data) {
    return (
      <div className="p-8 text-center text-sm text-slate-500">Generating shipping label(s)…</div>
    );
  }

  const s = data.shipment;
  const order = data.order;
  const org = data.organization;
  const totalBoxes = Math.max(1, s.numberOfBoxes ?? order?.numberOfBoxes ?? 1);
  const pieceAwbs =
    Array.isArray(s.pieceAwbs) && s.pieceAwbs.length > 0
      ? s.pieceAwbs
      : totalBoxes === 1
        ? [s.awb]
        : Array.from(
            { length: totalBoxes },
            (_, idx) => `${s.awb}-${String(idx + 1).padStart(3, '0')}`,
          );
  const tags =
    Array.isArray(s.tags) && s.tags.length > 0
      ? s.tags
      : Array.isArray(order?.tags)
        ? order.tags
        : [];
  const modeCode =
    s.mode === 'air' || s.courierCategory === 'by_air' || s.courierCategory === 'premium'
      ? 'AR'
      : 'SF';
  const orgCode = s.originHubCode || 'M40';
  const dstCode = s.destHubCode || 'D11';
  const routingCode = s.routingCode || `${orgCode}-${dstCode}-`;
  const serviceBadge = s.serviceBadge || (modeCode === 'AR' ? '7X' : '7');
  const eWayBill = s.eWayBillNumber || order?.eWayBillNumber || '-';
  const actualKg = ((order?.packageDetails?.weightGrams ?? s.chargedWeightGrams) / 1000).toFixed(3);
  const billedKg = (s.chargedWeightGrams / 1000).toFixed(2);
  const dims = order?.packageDetails
    ? `${order.packageDetails.lengthCm}×${order.packageDetails.breadthCm}×${order.packageDetails.heightCm} cm`
    : '';
  const invNumber = s.invoiceNumber || `SX-REF-${s.orderNumber}`;
  const shipValue = order?.orderValue ?? s.codAmount ?? s.totalCharge;
  const sellerGstin = org?.gstin || '';

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="btn-secondary py-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to {isAdmin ? 'All Shipments' : 'Shipments'}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-800">
            {s.courierName} • {pieceAwbs.length} {pieceAwbs.length === 1 ? 'Slip' : 'Slips'}
          </span>
          <Link href={invoiceHref} className="btn-secondary py-2 text-xs">
            <FileText className="h-4 w-4" /> Tax Invoice
          </Link>
          <button type="button" onClick={() => window.print()} className="btn-primary py-2 text-xs">
            <Printer className="h-4 w-4" />{' '}
            {pieceAwbs.length > 1 ? `Print All ${pieceAwbs.length} Slips` : 'Print 4×6 Label'}
          </button>
        </div>
      </div>

      {/* Thermal Boxed Shipping Labels (1 page per box) */}
      <div className="space-y-6 print:space-y-0">
        {pieceAwbs.map((pieceAwb, idx) => {
          const pcsText = `${String(idx + 1).padStart(3, '0')} of ${String(pieceAwbs.length).padStart(3, '0')}`;
          const isLast = idx === pieceAwbs.length - 1;
          return (
            <div
              key={pieceAwb}
              className="mx-auto max-w-[460px] border-2 border-slate-950 bg-white text-slate-950 shadow-lg print:max-w-none print:shadow-none"
              style={!isLast ? { pageBreakAfter: 'always', breakAfter: 'page' } : undefined}
            >
              {/* Row 1: Partner Brand Header */}
              <div className="flex items-center justify-between border-b-2 border-slate-950 px-3.5 py-2.5">
                {renderPartnerMark(s.courierName, s.courierCode)}
                <span className="rounded border border-slate-950 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider">
                  {s.paymentMode === 'cod' ? 'COD' : 'PREPAID'}
                </span>
              </div>

              {/* Row 2: Service | ORG | DST | Routing Code */}
              <div className="grid grid-cols-12 border-b-2 border-slate-950">
                <div className="col-span-6 flex flex-col justify-between border-r-2 border-slate-950 px-3.5 py-2.5">
                  <p className="text-sm font-black leading-tight">{s.serviceName}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <span>
                      Mode: <strong className="font-black">{modeCode}</strong>
                    </span>
                    <span>
                      Pcs: <strong className="font-mono font-black">{pcsText}</strong>
                    </span>
                  </div>
                </div>
                <div className="col-span-6 flex flex-col">
                  <div className="grid grid-cols-2 border-b-2 border-slate-950 text-center">
                    <div className="border-r-2 border-slate-950 px-2 py-1.5">
                      <p className="text-[9px] font-bold uppercase text-slate-600">ORG</p>
                      <p className="font-mono text-base font-black">{orgCode}</p>
                    </div>
                    <div className="px-2 py-1.5">
                      <p className="text-[9px] font-bold uppercase text-slate-600">DST</p>
                      <p className="font-mono text-base font-black">{dstCode}</p>
                    </div>
                  </div>
                  <div className="px-2 py-1.5 text-center">
                    <p className="text-[9px] font-bold uppercase text-slate-600">ROUTING CODE</p>
                    <p className="font-mono text-sm font-black">{routingCode}</p>
                  </div>
                </div>
              </div>

              {/* Row 3: Main AWB Barcode + Service Badge (7 / 7X) */}
              <div className="grid grid-cols-12 items-center border-b-2 border-slate-950 px-3.5 py-3">
                <div className="col-span-9 pr-3 text-center">
                  <BarcodeSvg value={pieceAwb} height={64} ariaLabel={`AWB barcode ${pieceAwb}`} />
                  <p className="mt-1 font-mono text-base font-black tracking-[0.14em]">
                    {pieceAwb}
                  </p>
                  {pieceAwbs.length > 1 && (
                    <p className="font-mono text-[10px] font-semibold text-slate-600">
                      Master AWB: {s.awb}
                    </p>
                  )}
                </div>
                <div className="col-span-3 flex justify-end">
                  <div className="flex h-16 w-16 items-center justify-center border-2 border-slate-950 text-2xl font-black">
                    {serviceBadge}
                  </div>
                </div>
              </div>

              {/* Row 4: Deliver To + HUGE PIN Box */}
              <div className="grid grid-cols-12 border-b-2 border-slate-950">
                <div className="col-span-8 border-r-2 border-slate-950 px-3.5 py-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-600">
                    Deliver To
                  </p>
                  <p className="mt-0.5 text-sm font-black leading-snug">
                    {s.deliverySnapshot.name}
                  </p>
                  <p className="text-xs leading-snug">{s.deliverySnapshot.addressLine1}</p>
                  {s.deliverySnapshot.addressLine2 && (
                    <p className="text-xs leading-snug">{s.deliverySnapshot.addressLine2}</p>
                  )}
                  <p className="mt-1 text-xs font-black uppercase">
                    {s.deliverySnapshot.city}, PIN:{s.deliverySnapshot.pincode},{' '}
                    {s.deliverySnapshot.state}, IN
                  </p>
                  <p className="mt-0.5 text-xs font-bold">Ph: {s.deliverySnapshot.phone}</p>
                </div>
                <div className="col-span-4 flex flex-col items-center justify-center px-2 py-3 text-center">
                  <p className="text-[10px] font-bold uppercase text-slate-600">PIN</p>
                  <p className="font-mono text-2xl font-black tracking-tight">
                    {s.deliverySnapshot.pincode}
                  </p>
                </div>
              </div>

              {/* Row 5: Shipped By / Return Address + Order Barcode */}
              <div className="grid grid-cols-12 border-b-2 border-slate-950">
                <div className="col-span-7 border-r-2 border-slate-950 px-3.5 py-2.5 text-[11px] leading-snug">
                  <p className="text-[9px] font-bold uppercase text-slate-600">
                    From (If undelivered, return to)
                  </p>
                  <p className="mt-0.5 font-black">
                    {org?.billing?.legalName || org?.name || s.pickupSnapshot.label}
                  </p>
                  <p>{s.pickupSnapshot.addressLine1}</p>
                  <p className="font-semibold">
                    {s.pickupSnapshot.city}, {s.pickupSnapshot.state} — {s.pickupSnapshot.pincode}
                  </p>
                  <p>Ph: {s.pickupSnapshot.phone}</p>
                  {sellerGstin && (
                    <p className="font-mono text-[10px] font-bold">GSTIN: {sellerGstin}</p>
                  )}
                </div>
                <div className="col-span-5 flex flex-col justify-center px-2.5 py-2 text-center">
                  <p className="text-[9px] font-bold uppercase text-slate-600">
                    Order #: <span className="font-mono text-slate-950">{s.orderNumber}</span>
                  </p>
                  <div className="my-1">
                    <BarcodeSvg value={s.orderNumber} height={28} ariaLabel={`Order ${s.orderNumber}`} />
                  </div>
                  <p className="text-[10px] font-semibold">
                    Inv: <span className="font-mono">{invNumber}</span>
                  </p>
                </div>
              </div>

              {/* Row 6: Payment | Weight | E-Way Bill */}
              <div className="grid grid-cols-12 border-b-2 border-slate-950 text-xs">
                <div className="col-span-6 border-r-2 border-slate-950 px-3 py-2">
                  <p className="text-[9px] font-bold uppercase text-slate-600">
                    {s.paymentMode === 'cod' ? 'COD' : 'PREPAID'}
                  </p>
                  <p className="mt-0.5 text-[11px] font-black uppercase">
                    {s.paymentMode === 'cod'
                      ? `COLLECT ${formatCurrency(s.codAmount)}`
                      : 'NO MONEY TO BE COLLECTED'}
                  </p>
                </div>
                <div className="col-span-3 border-r-2 border-slate-950 px-2 py-2">
                  <p className="text-[9px] font-bold uppercase text-slate-600">WEIGHT</p>
                  <p className="mt-0.5 font-mono text-xs font-black">
                    {billedKg}/{actualKg}
                  </p>
                  {dims && <p className="font-mono text-[9px] text-slate-600">{dims}</p>}
                </div>
                <div className="col-span-3 px-2 py-2">
                  <p className="text-[9px] font-bold uppercase text-slate-600">E-WAY BILL</p>
                  <p className="mt-0.5 truncate font-mono text-[10px] font-black">{eWayBill}</p>
                </div>
              </div>

              {/* Row 7: Inv Date | Ship Value | Freight Bill */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-slate-950 px-3.5 py-1.5 text-[10px] font-semibold">
                <span>Ship: {fmtShortDate(s.createdAt)}</span>
                <span>Ship Value: {formatCurrency(shipValue)}</span>
                <span>Bill: {formatCurrency(s.totalCharge)} (incl. GST)</span>
              </div>

              {/* Row 8: Customer Ref / Tag Number Barcode (DTDC-style bottom barcode) */}
              <div className="px-3.5 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[9px] font-bold uppercase text-slate-600">
                    Customer Ref / Tag No.
                  </p>
                  <p className="text-right font-mono text-[9px] font-semibold text-slate-700">
                    Booked {fmtBookedTime(s.createdAt)}
                  </p>
                </div>

                {tags.length > 0 ? (
                  <div
                    className={`mt-1.5 ${tags.length > 1 ? 'grid grid-cols-2 gap-3' : 'max-w-[260px]'}`}
                  >
                    {tags.map((tag) => (
                      <div key={tag} className="text-center">
                        <p className="font-mono text-lg font-black leading-none tracking-widest">
                          {tag}
                        </p>
                        <div className="mt-1">
                          <BarcodeSvg value={tag} height={36} ariaLabel={`Tag barcode ${tag}`} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-1 font-mono text-xs text-slate-400">—</p>
                )}

                <div className="mt-2 flex items-center justify-between border-t border-slate-200 pt-1.5 text-[9px] text-slate-500">
                  <span>Auto-generated label • No signature required</span>
                  <span className="font-bold text-brand-900">Powered by Speed Express</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
