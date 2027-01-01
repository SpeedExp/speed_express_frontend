'use client';

import React from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer, Tag } from 'lucide-react';
import { api } from '@/lib/api';
import { BrandLogo } from '@/components/BrandLogo';
import { BarcodeSvg } from '@/components/BarcodeSvg';
import { amountToInrWords } from '@/lib/amountInWords';
import { formatCurrency, formatDate, formatWeight } from '@/lib/utils';

interface InvoiceDetail {
  shipment: {
    awb: string;
    numberOfBoxes?: number;
    pieceAwbs?: string[];
    tags?: string[];
    invoiceNumber?: string;
    invoiceDate?: string;
    mode?: 'air' | 'surface';
    routingCode?: string;
    eWayBillNumber?: string;
    orderNumber: string;
    courierName: string;
    serviceName: string;
    paymentMode: string;
    codAmount: number;
    shippingCharge: number;
    codCharge: number;
    gstAmount: number;
    totalCharge: number;
    gstBreakdown?: {
      isIntraState: boolean;
      taxRate: number;
      cgstAmount: number;
      sgstAmount: number;
      igstAmount: number;
    };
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
    pan?: string;
    supportEmail?: string;
    supportPhone?: string;
    billing?: {
      legalName?: string;
      addressLine1?: string;
      city?: string;
      state?: string;
      pincode?: string;
      email?: string;
      phone?: string;
    };
  } | null;
}

export default function TaxInvoicePage() {
  const params = useParams<{ awb: string }>();
  const searchParams = useSearchParams();
  const isAdmin = searchParams.get('admin') === '1';
  const awb = params.awb;
  const endpoint = isAdmin ? `/admin/shipments/${awb}/detail` : `/shipments/${awb}`;
  const backHref = isAdmin ? '/dashboard/admin/shipments' : '/dashboard/shipments';
  const labelHref = `/dashboard/shipments/${awb}/label${isAdmin ? '?admin=1' : ''}`;

  const { data, isLoading } = useQuery({
    queryKey: ['shipment-invoice', awb, isAdmin],
    queryFn: async () => (await api.get<InvoiceDetail>(endpoint)).data,
  });

  if (isLoading || !data) {
    return <div className="p-8 text-center text-sm text-slate-500">Generating tax invoice…</div>;
  }

  const s = data.shipment;
  const order = data.order;
  const org = data.organization;
  const gst = s.gstBreakdown ?? {
    isIntraState: false,
    taxRate: 18,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: s.gstAmount,
  };
  const invNumber = s.invoiceNumber || `SX-REF-${s.orderNumber}`;
  const invDate = s.invoiceDate || s.createdAt;
  const boxes = Math.max(1, s.numberOfBoxes ?? order?.numberOfBoxes ?? 1);
  const items = order?.items ?? [{ name: 'Parcel Shipment', quantity: 1, unitPrice: order?.orderValue ?? 0 }];
  const taxableFreight = Math.round((s.shippingCharge + s.codCharge) * 100) / 100;
  const goodsTotal = items.reduce((sum, i) => sum + (i.unitPrice ?? 0) * i.quantity, 0);
  const dims = order?.packageDetails
    ? `${order.packageDetails.lengthCm} × ${order.packageDetails.breadthCm} × ${order.packageDetails.heightCm} cm`
    : '—';

  return (
    <div className="space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="btn-secondary py-2 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to {isAdmin ? 'All Shipments' : 'Shipments'}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link href={labelHref} className="btn-secondary py-2 text-xs">
            <Tag className="h-4 w-4" /> Shipping Label{boxes > 1 ? `s (${boxes})` : ''}
          </Link>
          <button type="button" onClick={() => window.print()} className="btn-primary py-2 text-xs">
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* A4 Tax Invoice Sheet */}
      <div className="mx-auto max-w-[820px] rounded-2xl border border-slate-300 bg-white p-6 text-slate-900 shadow-lg sm:p-10 print:max-w-none print:rounded-none print:border-0 print:p-4 print:shadow-none">
        {/* Top Bar */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-brand-950 pb-5">
          <div>
            <BrandLogo variant="light" height={34} />
            <p className="mt-2 text-xs text-slate-600">
              Saki Naka, Andheri East, Mumbai, Maharashtra 400072
            </p>
            <p className="text-xs text-slate-600">speedexpress072@gmail.com • speedxpress.in</p>
          </div>
          <div className="text-left sm:text-right">
            <h1 className="text-2xl font-black uppercase tracking-wider text-brand-950">
              Tax Invoice
            </h1>
            <p className="mt-1 font-mono text-xs font-bold text-slate-800">
              Invoice No.: {invNumber}
            </p>
            <p className="text-xs text-slate-600">Invoice Date: {formatDate(invDate)}</p>
            <p className="text-xs text-slate-600">
              Place of Supply: <strong className="text-slate-900">{s.deliverySnapshot.state}</strong>
              {' '}({gst.isIntraState ? 'Intra-State' : 'Inter-State'})
            </p>
          </div>
        </div>

        {/* Addresses + Barcode Row */}
        <div className="grid gap-5 border-b border-slate-200 py-5 sm:grid-cols-3">
          <div className="text-xs leading-relaxed">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Shipped By / Seller
            </p>
            <p className="mt-1 font-bold text-slate-950">
              {org?.billing?.legalName || org?.name || s.pickupSnapshot.label}
            </p>
            <p>{org?.billing?.addressLine1 || s.pickupSnapshot.addressLine1}</p>
            <p>
              {org?.billing?.city || s.pickupSnapshot.city},{' '}
              {org?.billing?.state || s.pickupSnapshot.state} —{' '}
              {org?.billing?.pincode || s.pickupSnapshot.pincode}
            </p>
            <p>Ph: {org?.billing?.phone || s.pickupSnapshot.phone}</p>
            {org?.gstin && (
              <p className="mt-0.5 font-mono font-bold text-brand-900">GSTIN: {org.gstin}</p>
            )}
            {org?.pan && <p className="font-mono text-[11px]">PAN: {org.pan}</p>}
          </div>

          <div className="text-xs leading-relaxed">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Ship To / Consignee
            </p>
            <p className="mt-1 font-bold text-slate-950">{s.deliverySnapshot.name}</p>
            <p>{s.deliverySnapshot.addressLine1}</p>
            {s.deliverySnapshot.addressLine2 && <p>{s.deliverySnapshot.addressLine2}</p>}
            <p>
              {s.deliverySnapshot.city}, {s.deliverySnapshot.state} — {s.deliverySnapshot.pincode}
            </p>
            <p>Ph: {s.deliverySnapshot.phone}</p>
          </div>

          <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
            <p className="text-[10px] font-bold uppercase text-slate-500">
              {s.courierName} • {s.mode === 'air' ? 'AIR' : 'SURFACE'}
            </p>
            <div className="my-1.5">
              <BarcodeSvg value={s.awb} height={38} ariaLabel={`Master AWB ${s.awb}`} />
            </div>
            <p className="font-mono text-xs font-black tracking-wider text-brand-950">{s.awb}</p>
            <p className="mt-0.5 font-mono text-[10px] text-slate-600">
              Order: {s.orderNumber}
            </p>
          </div>
        </div>

        {/* Shipment Summary Strip */}
        <div className="grid grid-cols-2 gap-3 border-b border-slate-200 py-3.5 text-xs sm:grid-cols-5">
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">Courier Partner</p>
            <p className="font-bold text-slate-900">{s.courierName}</p>
            <p className="text-[11px] text-slate-600">{s.serviceName}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">Boxes</p>
            <p className="font-bold text-slate-900">
              {boxes} {boxes === 1 ? 'Piece' : 'Pieces'}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">Billed Weight</p>
            <p className="font-bold text-slate-900">{formatWeight(s.chargedWeightGrams)}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">Dimensions</p>
            <p className="font-mono text-[11px] font-semibold text-slate-900">{dims}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-500">E-Way Bill</p>
            <p className="font-mono text-[11px] font-semibold text-slate-900">
              {s.eWayBillNumber || order?.eWayBillNumber || 'N/A'}
            </p>
          </div>
        </div>

        {/* Table 1: Product / Declared Goods Value */}
        <div className="mt-5">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-600">
            Shipment Contents (Declared Goods Value)
          </h2>
          <div className="overflow-x-auto rounded-lg border border-slate-300">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-[11px] font-bold uppercase text-slate-700">
                <tr>
                  <th className="px-3 py-2">Product Name &amp; SKU</th>
                  <th className="px-3 py-2">HSN</th>
                  <th className="px-3 py-2 text-right">Qty</th>
                  <th className="px-3 py-2 text-right">Unit Price</th>
                  <th className="px-3 py-2 text-right">Total Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((item, idx) => {
                  const unit = item.unitPrice ?? 0;
                  return (
                    <tr key={idx}>
                      <td className="px-3 py-2">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        {item.sku && (
                          <p className="font-mono text-[10px] text-slate-500">SKU: {item.sku}</p>
                        )}
                      </td>
                      <td className="px-3 py-2 font-mono text-slate-600">{item.hsnCode || '—'}</td>
                      <td className="px-3 py-2 text-right">{item.quantity}</td>
                      <td className="px-3 py-2 text-right">{formatCurrency(unit)}</td>
                      <td className="px-3 py-2 text-right font-semibold">
                        {formatCurrency(unit * item.quantity)}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={4} className="px-3 py-2 text-right">
                    Total Declared Goods Value ({s.paymentMode.toUpperCase()})
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatCurrency(order?.orderValue ?? goodsTotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Table 2: Courier Freight Tax Breakdown (SAC 996812) */}
        <div className="mt-6">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wider text-brand-900">
            Courier Freight Tax Breakdown (SAC 996812)
          </h2>
          <div className="overflow-x-auto rounded-lg border border-brand-950">
            <table className="w-full text-left text-xs">
              <thead className="bg-brand-950 text-[11px] font-bold uppercase text-white">
                <tr>
                  <th className="px-3 py-2.5">Description</th>
                  <th className="px-3 py-2.5">SAC</th>
                  <th className="px-3 py-2.5 text-right">Taxable</th>
                  <th className="px-3 py-2.5 text-right">CGST (9%)</th>
                  <th className="px-3 py-2.5 text-right">SGST (9%)</th>
                  <th className="px-3 py-2.5 text-right">IGST (18%)</th>
                  <th className="px-3 py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-3 py-2.5">
                    <p className="font-bold text-slate-900">
                      {s.courierName} — {s.serviceName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Freight charge ({formatWeight(s.chargedWeightGrams)})
                      {s.codCharge > 0 ? ` + COD fee ${formatCurrency(s.codCharge)}` : ''}
                    </p>
                  </td>
                  <td className="px-3 py-2.5 font-mono">996812</td>
                  <td className="px-3 py-2.5 text-right">{formatCurrency(taxableFreight)}</td>
                  <td className="px-3 py-2.5 text-right">{formatCurrency(gst.cgstAmount)}</td>
                  <td className="px-3 py-2.5 text-right">{formatCurrency(gst.sgstAmount)}</td>
                  <td className="px-3 py-2.5 text-right">{formatCurrency(gst.igstAmount)}</td>
                  <td className="px-3 py-2.5 text-right font-extrabold text-brand-950">
                    {formatCurrency(s.totalCharge)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Totals & Amount in Words */}
        <div className="mt-5 grid gap-4 border-b border-slate-200 pb-5 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Invoice Amount in Words
            </p>
            <p className="mt-1 text-sm font-bold text-brand-950">
              {amountToInrWords(s.totalCharge)}
            </p>
            {s.pieceAwbs && s.pieceAwbs.length > 1 && (
              <p className="mt-2 font-mono text-[10px] text-slate-600">
                <strong>Piece Barcodes ({s.pieceAwbs.length}):</strong> {s.pieceAwbs.join(', ')}
              </p>
            )}
          </div>
          <div className="space-y-1.5 rounded-xl bg-brand-50/60 p-4 text-xs sm:col-span-5">
            <div className="flex justify-between">
              <span className="text-slate-600">Base Freight</span>
              <span className="font-semibold">{formatCurrency(s.shippingCharge)}</span>
            </div>
            {s.codCharge > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-600">COD Handling Fee</span>
                <span className="font-semibold">{formatCurrency(s.codCharge)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-600">
                {gst.isIntraState ? 'CGST + SGST (18%)' : 'IGST (18%)'}
              </span>
              <span className="font-semibold">{formatCurrency(s.gstAmount)}</span>
            </div>
            <div className="flex justify-between border-t border-brand-200 pt-2 text-base font-black text-brand-950">
              <span>Grand Total</span>
              <span>{formatCurrency(s.totalCharge)}</span>
            </div>
          </div>
        </div>

        {/* Tag Number Barcodes */}
        {s.tags && s.tags.length > 0 && (
          <div className="border-b border-slate-200 py-4">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Customer Ref / Tag Number{s.tags.length > 1 ? 's' : ''}
            </p>
            <div className="flex flex-wrap gap-4">
              {s.tags.map((tag) => (
                <div
                  key={tag}
                  className="w-[200px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-center"
                >
                  <p className="font-mono text-sm font-black tracking-widest text-brand-950">
                    {tag}
                  </p>
                  <BarcodeSvg value={tag} height={32} ariaLabel={`Tag barcode ${tag}`} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Disclaimer */}
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4 text-[10px] text-slate-500">
          <div className="max-w-md space-y-1">
            <p>All disputes are subject to Mumbai, Maharashtra jurisdiction only.</p>
            <p>
              This is a computer-generated GST tax invoice and does not require a physical
              signature.
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-extrabold text-brand-950">Powered by Speed Express</p>
            <p>speedxpress.in</p>
          </div>
        </div>
      </div>
    </div>
  );
}
