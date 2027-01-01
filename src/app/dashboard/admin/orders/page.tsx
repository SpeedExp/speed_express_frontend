'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertCircle, Download, Eye, FileText, Pencil, Printer, Save, Search, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { OrderTagsInput, mergeTagsWithDraft } from '@/components/OrderTagsInput';
import { BarcodeSvg } from '@/components/BarcodeSvg';
import { CustomSelect, type SelectOption } from '@/components/CustomSelect';
import {
  hasErrors,
  inputErrorClass,
  isValidPhone,
  isValidPincode,
  type FieldErrors,
} from '@/lib/validation';
import { downloadCsv } from '@/lib/csv';
import { formatCurrency, formatDateTime, formatWeight } from '@/lib/utils';

type CourierCategory = 'by_road' | 'by_air' | 'premium';
type ShipmentType = 'document' | '1_5_kg' | '1_kg';
type OrderStatus = 'pending' | 'ready_to_ship' | 'booked' | 'cancelled' | 'delivered';

const CATEGORY_LABELS: Record<CourierCategory, string> = {
  by_road: 'By Road',
  by_air: 'By Air',
  premium: 'Premium',
};

const SHIPMENT_TYPE_LABELS: Record<ShipmentType, string> = {
  document: 'Document',
  '1_5_kg': '1/5 KG',
  '1_kg': '1 KG',
};

const ORDER_STATUS_OPTIONS: Array<SelectOption<OrderStatus>> = [
  { value: 'pending', label: 'Pending', dotClass: 'bg-slate-400', description: 'Awaiting confirmation' },
  { value: 'ready_to_ship', label: 'Ready to Ship', dotClass: 'bg-amber-500', description: 'Unbooked, ready for dispatch' },
  { value: 'booked', label: 'Booked', dotClass: 'bg-brand-600', description: 'AWB assigned' },
  { value: 'delivered', label: 'Delivered', dotClass: 'bg-emerald-500', description: 'Completed delivery' },
  { value: 'cancelled', label: 'Cancelled', dotClass: 'bg-rose-500', description: 'Order cancelled' },
];

const STATUS_FILTER_OPTIONS: Array<SelectOption<string>> = [
  { value: '', label: 'All Statuses', dotClass: 'bg-slate-300' },
  { value: 'pending', label: 'Pending', dotClass: 'bg-slate-400' },
  { value: 'ready_to_ship', label: 'Ready to Ship', dotClass: 'bg-amber-500' },
  { value: 'booked', label: 'Booked', dotClass: 'bg-brand-600' },
  { value: 'delivered', label: 'Delivered', dotClass: 'bg-emerald-500' },
  { value: 'cancelled', label: 'Cancelled', dotClass: 'bg-rose-500' },
];

const MODE_FILTER_OPTIONS: Array<SelectOption<string>> = [
  { value: '', label: 'All Modes' },
  { value: 'prepaid', label: 'Prepaid', dotClass: 'bg-emerald-500' },
  { value: 'cod', label: 'Cash on Delivery', dotClass: 'bg-amber-500' },
];

interface AdminOrder {
  _id: string;
  orderNumber: string;
  status: OrderStatus;
  paymentMode: 'prepaid' | 'cod';
  courierCategory?: CourierCategory;
  shipmentType?: ShipmentType;
  preferredCourierCode?: string;
  tags?: string[];
  numberOfBoxes?: number;
  eWayBillNumber?: string;
  orderValue: number;
  codAmount: number;
  channel: string;
  notes?: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    addressLine1: string;
    addressLine2?: string;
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
  items: Array<{ name: string; sku?: string; quantity: number; unitPrice: number }>;
  organizationId?: { name: string; slug: string };
  createdBy?: { name: string; email: string };
  shipmentId?: {
    awb: string;
    status: string;
    serviceName: string;
    totalCharge: number;
    shippingCharge?: number;
    codCharge?: number;
    gstAmount?: number;
    numberOfBoxes?: number;
    pieceAwbs?: string[];
    tags?: string[];
  } | null;
  createdAt: string;
}

interface EditFormState {
  status: OrderStatus;
  paymentMode: 'prepaid' | 'cod';
  courierCategory: CourierCategory;
  shipmentType: ShipmentType;
  preferredCourierCode: string;
  orderValue: string;
  codAmount: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  itemName: string;
  itemQty: string;
  weightGrams: string;
  lengthCm: string;
  breadthCm: string;
  heightCm: string;
  numberOfBoxes: string;
  eWayBillNumber: string;
  notes: string;
}

export default function AdminOrdersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [editing, setEditing] = useState<AdminOrder | null>(null);
  const [editForm, setEditForm] = useState<EditFormState | null>(null);
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editTagDraft, setEditTagDraft] = useState('');
  const [editErrors, setEditErrors] = useState<FieldErrors<keyof EditFormState>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['admin-orders', search, status, paymentMode],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (paymentMode) params.set('paymentMode', paymentMode);
      return api.get<AdminOrder[]>(`/admin/orders?${params.toString()}`);
    },
  });

  const orders = data?.data ?? [];
  const meta = data?.meta as
    | {
        total?: number;
        summary?: {
          totalOrderValue?: number;
          totalCodValue?: number;
          byStatus?: Record<string, number>;
        };
      }
    | undefined;

  const openEditModal = (order: AdminOrder) => {
    setSelected(null);
    setEditing(order);
    setEditTags(order.tags ?? []);
    setEditTagDraft('');
    setEditErrors({});
    setEditForm({
      status: order.status,
      paymentMode: order.paymentMode,
      courierCategory: order.courierCategory ?? 'by_road',
      shipmentType: order.shipmentType ?? 'document',
      preferredCourierCode: order.preferredCourierCode ?? '',
      orderValue: String(order.orderValue),
      codAmount: String(order.codAmount ?? 0),
      customerName: order.customer.name,
      customerPhone: order.customer.phone.replace(/\D/g, '').slice(-10),
      customerEmail: order.customer.email ?? '',
      addressLine1: order.customer.addressLine1,
      city: order.customer.city,
      state: order.customer.state,
      pincode: order.customer.pincode,
      itemName: order.items[0]?.name ?? 'Parcel',
      itemQty: String(order.items[0]?.quantity ?? 1),
      weightGrams: String(order.packageDetails.weightGrams),
      lengthCm: String(order.packageDetails.lengthCm),
      breadthCm: String(order.packageDetails.breadthCm),
      heightCm: String(order.packageDetails.heightCm),
      numberOfBoxes: String(Math.max(1, order.numberOfBoxes ?? 1)),
      eWayBillNumber: order.eWayBillNumber ?? '',
      notes: order.notes ?? '',
    });
  };

  const updateEditField = <K extends keyof EditFormState>(field: K, value: EditFormState[K]) => {
    setEditForm((prev) => (prev ? { ...prev, [field]: value } : prev));
    if (editErrors[field]) setEditErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editing || !editForm) throw new Error('No order selected');
      const orderVal = Number(editForm.orderValue);
      const qty = Math.max(1, Number(editForm.itemQty) || 1);
      return api.patch<AdminOrder>(`/admin/orders/${editing._id}`, {
        status: editForm.status,
        paymentMode: editForm.paymentMode,
        courierCategory: editForm.courierCategory,
        shipmentType: editForm.shipmentType,
        preferredCourierCode: editForm.preferredCourierCode.trim(),
        tags: mergeTagsWithDraft(editTags, editTagDraft),
        numberOfBoxes: Math.max(1, Math.min(50, Math.round(Number(editForm.numberOfBoxes) || 1))),
        eWayBillNumber: editForm.eWayBillNumber.trim(),
        orderValue: orderVal,
        codAmount: editForm.paymentMode === 'cod' ? Number(editForm.codAmount || orderVal) : 0,
        customer: {
          name: editForm.customerName.trim(),
          phone: editForm.customerPhone.trim(),
          email: editForm.customerEmail.trim(),
          addressLine1: editForm.addressLine1.trim(),
          city: editForm.city.trim(),
          state: editForm.state.trim(),
          pincode: editForm.pincode.trim(),
        },
        items: [
          {
            name: editForm.itemName.trim(),
            quantity: qty,
            unitPrice: Math.round((orderVal / qty) * 100) / 100,
          },
          ...editing.items.slice(1),
        ],
        packageDetails: {
          weightGrams: Number(editForm.weightGrams),
          lengthCm: Number(editForm.lengthCm),
          breadthCm: Number(editForm.breadthCm),
          heightCm: Number(editForm.heightCm),
        },
        notes: editForm.notes.trim(),
      });
    },
    onSuccess: (res) => {
      toast.success(`Order ${res.data.orderNumber} updated successfully`);
      setEditing(null);
      setEditForm(null);
      setEditErrors({});
      qc.invalidateQueries({ queryKey: ['admin-orders'] });
      qc.invalidateQueries({ queryKey: ['admin-overview'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not update order'),
  });

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editForm) return;
    const next: FieldErrors<keyof EditFormState> = {};

    if (!editForm.customerName.trim() || editForm.customerName.trim().length < 2) {
      next.customerName = 'Customer name is required';
    }
    if (!isValidPhone(editForm.customerPhone)) {
      next.customerPhone = 'Enter a valid 10-digit phone';
    }
    if (editForm.customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.customerEmail.trim())) {
      next.customerEmail = 'Enter a valid email';
    }
    if (!editForm.addressLine1.trim() || editForm.addressLine1.trim().length < 4) {
      next.addressLine1 = 'Address must be at least 4 chars';
    }
    if (!editForm.city.trim()) next.city = 'City is required';
    if (!editForm.state.trim()) next.state = 'State is required';
    if (!isValidPincode(editForm.pincode)) next.pincode = 'Enter a 6-digit pincode';
    if (!editForm.itemName.trim()) next.itemName = 'Product name is required';
    if (!Number(editForm.orderValue) || Number(editForm.orderValue) < 1) {
      next.orderValue = 'Must be at least ₹1';
    }
    if (!Number(editForm.weightGrams) || Number(editForm.weightGrams) < 50) {
      next.weightGrams = 'Min 50 g';
    }
    if (Number(editForm.lengthCm) < 1) next.lengthCm = 'Min 1 cm';
    if (Number(editForm.breadthCm) < 1) next.breadthCm = 'Min 1 cm';
    if (Number(editForm.heightCm) < 1) next.heightCm = 'Min 1 cm';
    if (editForm.eWayBillNumber.trim() && !/^\d{12}$/.test(editForm.eWayBillNumber.trim())) {
      next.eWayBillNumber = 'Must be 12 digits';
    }

    setEditErrors(next);
    if (hasErrors(next)) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    updateMutation.mutate();
  };

  const editWeightNum = Math.max(0, Number(editForm?.weightGrams) || 0);
  const editVolumeCm3 =
    Math.max(0, Number(editForm?.lengthCm) || 0) *
    Math.max(0, Number(editForm?.breadthCm) || 0) *
    Math.max(0, Number(editForm?.heightCm) || 0);
  const editVolGrams =
    editVolumeCm3 > 0 ? Math.max(1, Math.ceil((editVolumeCm3 * 1000) / 5000 - 1e-9)) : 0;
  const editBilledGrams = Math.max(
    500,
    Math.ceil(Math.max(editWeightNum, editVolGrams) / 500 - 1e-9) * 500,
  );
  const editIsVolHigher = editVolGrams > editWeightNum && editVolGrams > 0;

  const exportCsv = () => {
    downloadCsv(
      `speed-express-orders-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Order #',
        'Organization',
        'Created By',
        'Customer',
        'City',
        'Pincode',
        'Category',
        'Shipment Type',
        'Mode',
        'Order Value',
        'COD',
        'Status',
        'AWB',
        'Date',
      ],
      orders.map((o) => [
        o.orderNumber,
        o.organizationId?.name || '',
        o.createdBy?.email || '',
        o.customer.name,
        o.customer.city,
        o.customer.pincode,
        CATEGORY_LABELS[o.courierCategory ?? 'by_road'],
        SHIPMENT_TYPE_LABELS[o.shipmentType ?? 'document'],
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
            Cross-tenant master view — view, edit, and export orders across all sellers.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={orders.length === 0}
          className="btn-secondary text-xs"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Orders Found</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-950">
            {meta?.total ?? orders.length}
          </p>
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
        <CustomSelect
          ariaLabel="Filter by status"
          value={status}
          onChange={setStatus}
          options={STATUS_FILTER_OPTIONS}
        />
        <CustomSelect
          ariaLabel="Filter by payment mode"
          value={paymentMode}
          onChange={setPaymentMode}
          options={MODE_FILTER_OPTIONS}
        />
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Order / Date</th>
                <th className="whitespace-nowrap px-5 py-3">Business / User</th>
                <th className="whitespace-nowrap px-5 py-3">Customer</th>
                <th className="whitespace-nowrap px-5 py-3">Service</th>
                <th className="whitespace-nowrap px-5 py-3">Value / Mode</th>
                <th className="whitespace-nowrap px-5 py-3">Status</th>
                <th className="whitespace-nowrap px-5 py-3">AWB</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                    Loading all platform orders…
                  </td>
                </tr>
              )}
              {orders.map((o) => (
                <tr key={o._id} className="hover:bg-brand-50/30">
                  <td className="px-5 py-3.5">
                    <p className="font-mono text-xs font-bold text-brand-900">{o.orderNumber}</p>
                    <p className="text-[11px] text-slate-500">{formatDateTime(o.createdAt)}</p>
                    {o.tags && o.tags.length > 0 && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {o.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-brand-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-800"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-bold text-brand-950">
                      {o.organizationId?.name || '—'}
                    </p>
                    <p className="text-[11px] text-slate-500">{o.createdBy?.email || '—'}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-semibold text-slate-900">{o.customer.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {o.customer.city} ({o.customer.pincode})
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    <p className="font-bold text-brand-900">
                      {CATEGORY_LABELS[o.courierCategory ?? 'by_road']}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {SHIPMENT_TYPE_LABELS[o.shipmentType ?? 'document']}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-xs font-bold text-brand-950">
                      {formatCurrency(o.orderValue)}
                    </p>
                    <StatusBadge status={o.paymentMode} className="mt-1 text-[10px]" />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-brand-700">
                    {o.shipmentId?.awb || 'Not booked'}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                      {o.shipmentId?.awb && (
                        <Link
                          href={`/dashboard/shipments/${o.shipmentId.awb}/invoice?admin=1`}
                          title="Download / Print Tax Invoice"
                          className="btn-secondary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs"
                        >
                          <FileText className="h-3.5 w-3.5 shrink-0" /> Invoice
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(o)}
                        className="btn-primary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs"
                      >
                        <Pencil className="h-3.5 w-3.5 shrink-0" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelected(o)}
                        className="btn-secondary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0" /> View
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {!isLoading && orders.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                    No orders match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="light-scroll max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-mono text-lg font-extrabold text-brand-950">
                  {selected.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {selected.organizationId?.name} • {formatDateTime(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-brand-50/50 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-500">Status</p>
                  <StatusBadge status={selected.status} className="mt-1" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-slate-500">Service</p>
                  <p className="mt-1 text-xs font-bold text-brand-950">
                    {CATEGORY_LABELS[selected.courierCategory ?? 'by_road']} •{' '}
                    {SHIPMENT_TYPE_LABELS[selected.shipmentType ?? 'document']}
                  </p>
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
                <p className="mt-1 font-bold text-slate-900">
                  {selected.customer.name} ({selected.customer.phone})
                </p>
                {selected.customer.email && (
                  <p className="text-xs text-slate-500">{selected.customer.email}</p>
                )}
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
                      <span>
                        {item.name} × {item.quantity}
                      </span>
                      <span className="font-semibold">{formatCurrency(item.unitPrice)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-500">
                  Charged Weight:{' '}
                  <strong>{formatWeight(selected.packageDetails.chargedWeightGrams)}</strong> •{' '}
                  {selected.packageDetails.lengthCm}×{selected.packageDetails.breadthCm}×
                  {selected.packageDetails.heightCm} cm •{' '}
                  <strong>{Math.max(1, selected.numberOfBoxes ?? 1)} Box(es)</strong>
                </p>
              </div>
              {selected.shipmentId && (
                <div className="rounded-xl border border-brand-200 bg-brand-50/40 p-4 text-xs">
                  <p className="text-[11px] font-bold uppercase text-brand-800">
                    Bill &amp; Box Barcodes
                  </p>
                  <p className="mt-1 font-mono font-bold text-brand-950">
                    Master AWB: {selected.shipmentId.awb} • Total Bill:{' '}
                    {formatCurrency(selected.shipmentId.totalCharge)}
                  </p>
                  {selected.shipmentId.pieceAwbs && selected.shipmentId.pieceAwbs.length > 1 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selected.shipmentId.pieceAwbs.map((code, i) => (
                        <span
                          key={code}
                          className="rounded border border-brand-200 bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-brand-900"
                        >
                          Box {i + 1}: {code}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {selected.tags && selected.tags.length > 0 && (
                <div className="rounded-xl border border-slate-200 p-4">
                  <p className="mb-2 text-[11px] font-bold uppercase text-slate-500">
                    Tag Number Barcodes
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selected.tags.map((tag) => (
                      <div key={tag} className="rounded-lg border border-slate-200 bg-white p-2 text-center">
                        <p className="mb-1 font-mono text-xs font-black tracking-widest text-brand-950">
                          {tag}
                        </p>
                        <BarcodeSvg value={tag} height={32} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {selected.notes && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
                  <strong className="text-slate-800">Notes:</strong> {selected.notes}
                </div>
              )}
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="btn-secondary"
                >
                  Close
                </button>
                {selected.shipmentId?.awb && (
                  <>
                    <Link
                      href={`/dashboard/shipments/${selected.shipmentId.awb}/invoice?admin=1`}
                      className="btn-secondary"
                    >
                      <FileText className="h-4 w-4" /> Tax Invoice
                    </Link>
                    <Link
                      href={`/dashboard/shipments/${selected.shipmentId.awb}/label?admin=1`}
                      className="btn-secondary"
                    >
                      <Printer className="h-4 w-4" /> Label{(selected.numberOfBoxes ?? 1) > 1 ? `s (${selected.numberOfBoxes})` : ''}
                    </Link>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => openEditModal(selected)}
                  className="btn-primary"
                >
                  <Pencil className="h-4 w-4" /> Edit Order
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Edit Order Modal */}
      {editing && editForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-3 backdrop-blur-xs sm:p-4">
          <div className="light-scroll max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div>
                <h3 className="font-mono text-lg font-extrabold text-brand-950">
                  Edit {editing.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {editing.organizationId?.name || 'Seller Order'} • Changes are recorded in the
                  platform audit log.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setEditForm(null);
                }}
                aria-label="Close edit modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form noValidate onSubmit={handleSaveEdit} className="space-y-4 p-5 sm:p-6">
              {editing.shipmentId?.awb && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    This order is already booked (AWB{' '}
                    <strong className="font-mono">{editing.shipmentId.awb}</strong>). Edits update
                    the order record only — manage delivery tracking under Admin → Shipments.
                  </span>
                </div>
              )}

              {/* Service & Status */}
              <div className="space-y-3 rounded-2xl border border-brand-100 bg-brand-50/50 p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-brand-900">
                  1. Status &amp; Service
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Order Status</label>
                    <CustomSelect<OrderStatus>
                      ariaLabel="Order status"
                      value={editForm.status}
                      onChange={(val) => updateEditField('status', val)}
                      options={ORDER_STATUS_OPTIONS}
                    />
                  </div>
                  <div>
                    <label className="label-text">Payment Mode</label>
                    <div className="grid h-[42px] grid-cols-2 gap-1 rounded-xl bg-white/80 p-1 ring-1 ring-slate-200">
                      {(
                        [
                          { v: 'prepaid', l: 'Prepaid' },
                          { v: 'cod', l: 'COD' },
                        ] as const
                      ).map((pm) => (
                        <button
                          key={pm.v}
                          type="button"
                          onClick={() => updateEditField('paymentMode', pm.v)}
                          className={`rounded-lg text-xs font-bold transition ${
                            editForm.paymentMode === pm.v
                              ? 'bg-brand-900 text-white shadow-sm'
                              : 'text-slate-600 hover:bg-brand-50'
                          }`}
                        >
                          {pm.l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Courier Category</label>
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/80 p-1 ring-1 ring-slate-200">
                      {(
                        [
                          { v: 'by_road', l: 'By Road' },
                          { v: 'by_air', l: 'By Air' },
                          { v: 'premium', l: 'Premium' },
                        ] as const
                      ).map((c) => (
                        <button
                          key={c.v}
                          type="button"
                          onClick={() => updateEditField('courierCategory', c.v)}
                          className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                            editForm.courierCategory === c.v
                              ? 'bg-brand-600 text-white shadow-sm'
                              : 'text-slate-600 hover:bg-brand-50'
                          }`}
                        >
                          {c.l}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="label-text">Shipment Type</label>
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/80 p-1 ring-1 ring-slate-200">
                      {(
                        [
                          { v: 'document', l: 'Document' },
                          { v: '1_5_kg', l: '1/5 KG' },
                          { v: '1_kg', l: '1 KG' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.v}
                          type="button"
                          onClick={() => updateEditField('shipmentType', t.v)}
                          className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                            editForm.shipmentType === t.v
                              ? 'bg-brand-900 text-white shadow-sm'
                              : 'text-slate-600 hover:bg-brand-50'
                          }`}
                        >
                          {t.l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Customer Details */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-brand-900">
                  2. Customer &amp; Address
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="label-text">
                      Name <RequiredMark />
                    </label>
                    <input
                      className={`input-field ${inputErrorClass(editErrors.customerName)}`}
                      value={editForm.customerName}
                      onChange={(e) => updateEditField('customerName', e.target.value)}
                    />
                    <FieldError message={editErrors.customerName} />
                  </div>
                  <div>
                    <label className="label-text">
                      Phone <RequiredMark />
                    </label>
                    <input
                      inputMode="numeric"
                      maxLength={10}
                      className={`input-field font-mono ${inputErrorClass(editErrors.customerPhone)}`}
                      value={editForm.customerPhone}
                      onChange={(e) =>
                        updateEditField('customerPhone', e.target.value.replace(/\D/g, ''))
                      }
                    />
                    <FieldError message={editErrors.customerPhone} />
                  </div>
                  <div>
                    <label className="label-text">Email (optional)</label>
                    <input
                      type="email"
                      className={`input-field ${inputErrorClass(editErrors.customerEmail)}`}
                      value={editForm.customerEmail}
                      onChange={(e) => updateEditField('customerEmail', e.target.value)}
                    />
                    <FieldError message={editErrors.customerEmail} />
                  </div>
                </div>
                <div>
                  <label className="label-text">
                    Address <RequiredMark />
                  </label>
                  <input
                    className={`input-field ${inputErrorClass(editErrors.addressLine1)}`}
                    value={editForm.addressLine1}
                    onChange={(e) => updateEditField('addressLine1', e.target.value)}
                  />
                  <FieldError message={editErrors.addressLine1} />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="label-text">
                      City <RequiredMark />
                    </label>
                    <input
                      className={`input-field ${inputErrorClass(editErrors.city)}`}
                      value={editForm.city}
                      onChange={(e) => updateEditField('city', e.target.value)}
                    />
                    <FieldError message={editErrors.city} />
                  </div>
                  <div>
                    <label className="label-text">
                      State <RequiredMark />
                    </label>
                    <input
                      className={`input-field ${inputErrorClass(editErrors.state)}`}
                      value={editForm.state}
                      onChange={(e) => updateEditField('state', e.target.value)}
                    />
                    <FieldError message={editErrors.state} />
                  </div>
                  <div>
                    <label className="label-text">
                      Pincode <RequiredMark />
                    </label>
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      className={`input-field font-mono ${inputErrorClass(editErrors.pincode)}`}
                      value={editForm.pincode}
                      onChange={(e) =>
                        updateEditField('pincode', e.target.value.replace(/\D/g, ''))
                      }
                    />
                    <FieldError message={editErrors.pincode} />
                  </div>
                </div>
              </div>

              {/* Product & Package */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-brand-900">
                  3. Product, Value &amp; Package
                </p>
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="label-text">
                      Product Name <RequiredMark />
                    </label>
                    <input
                      className={`input-field ${inputErrorClass(editErrors.itemName)}`}
                      value={editForm.itemName}
                      onChange={(e) => updateEditField('itemName', e.target.value)}
                    />
                    <FieldError message={editErrors.itemName} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-text">Qty</label>
                    <input
                      type="number"
                      min={1}
                      className="input-field font-mono"
                      value={editForm.itemQty}
                      onChange={(e) => updateEditField('itemQty', e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="label-text">
                      Value (₹) <RequiredMark />
                    </label>
                    <input
                      type="number"
                      min={1}
                      className={`input-field font-mono ${inputErrorClass(editErrors.orderValue)}`}
                      value={editForm.orderValue}
                      onChange={(e) => updateEditField('orderValue', e.target.value)}
                    />
                    <FieldError message={editErrors.orderValue} />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="label-text">COD Amount (₹)</label>
                    <input
                      type="number"
                      min={0}
                      disabled={editForm.paymentMode === 'prepaid'}
                      className="input-field font-mono"
                      value={editForm.paymentMode === 'prepaid' ? '0' : editForm.codAmount}
                      onChange={(e) => updateEditField('codAmount', e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div>
                    <label className="label-text">Weight (g)</label>
                    <input
                      type="number"
                      min={50}
                      className={`input-field font-mono ${inputErrorClass(editErrors.weightGrams)}`}
                      value={editForm.weightGrams}
                      onChange={(e) => updateEditField('weightGrams', e.target.value)}
                    />
                    <FieldError message={editErrors.weightGrams} />
                  </div>
                  <div>
                    <label className="label-text">Length (cm)</label>
                    <input
                      type="number"
                      min={1}
                      className={`input-field font-mono ${inputErrorClass(editErrors.lengthCm)}`}
                      value={editForm.lengthCm}
                      onChange={(e) => updateEditField('lengthCm', e.target.value)}
                    />
                    <FieldError message={editErrors.lengthCm} />
                  </div>
                  <div>
                    <label className="label-text">Breadth (cm)</label>
                    <input
                      type="number"
                      min={1}
                      className={`input-field font-mono ${inputErrorClass(editErrors.breadthCm)}`}
                      value={editForm.breadthCm}
                      onChange={(e) => updateEditField('breadthCm', e.target.value)}
                    />
                    <FieldError message={editErrors.breadthCm} />
                  </div>
                  <div>
                    <label className="label-text">Height (cm)</label>
                    <input
                      type="number"
                      min={1}
                      className={`input-field font-mono ${inputErrorClass(editErrors.heightCm)}`}
                      value={editForm.heightCm}
                      onChange={(e) => updateEditField('heightCm', e.target.value)}
                    />
                    <FieldError message={editErrors.heightCm} />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="label-text">Boxes</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      className="input-field font-mono"
                      value={editForm.numberOfBoxes}
                      onChange={(e) => updateEditField('numberOfBoxes', e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-500">
                      ({editForm.lengthCm || 0} × {editForm.breadthCm || 0} × {editForm.heightCm || 0}) ={' '}
                      {editVolumeCm3.toLocaleString('en-IN')} cm³ ÷ 5000 ={' '}
                      {(editVolGrams / 1000).toFixed(2)} kg
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-bold ${
                        editIsVolHigher
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-brand-100 text-brand-800'
                      }`}
                    >
                      New Billed: {formatWeight(editBilledGrams)} (0.5 kg slab)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4">
                    <span>
                      Actual: <strong>{formatWeight(editWeightNum)}</strong>
                    </span>
                    <span>
                      Volumetric:{' '}
                      <strong className={editIsVolHigher ? 'text-amber-700' : 'text-slate-900'}>
                        {formatWeight(editVolGrams)}
                      </strong>
                    </span>
                  </div>
                </div>

                <div>
                  <OrderTagsInput
                    tags={editTags}
                    onChange={setEditTags}
                    draft={editTagDraft}
                    onDraftChange={setEditTagDraft}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Preferred Courier Partner Code (optional)</label>
                    <input
                      className="input-field font-mono text-xs"
                      value={editForm.preferredCourierCode}
                      onChange={(e) => updateEditField('preferredCourierCode', e.target.value)}
                      placeholder="e.g. speedx-surface, delhivery-surface, speedx-air, bluedart-air"
                    />
                  </div>
                  <div>
                    <label className="label-text">E-Way Bill (12 digits)</label>
                    <input
                      inputMode="numeric"
                      maxLength={12}
                      className={`input-field font-mono text-xs ${inputErrorClass(editErrors.eWayBillNumber)}`}
                      value={editForm.eWayBillNumber}
                      onChange={(e) =>
                        updateEditField('eWayBillNumber', e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="12-digit E-Way Bill"
                    />
                    <FieldError message={editErrors.eWayBillNumber} />
                  </div>
                </div>
                <div>
                  <label className="label-text">Admin / Order Notes</label>
                  <textarea
                    rows={2}
                    maxLength={500}
                    className="input-field resize-none"
                    value={editForm.notes}
                    onChange={(e) => updateEditField('notes', e.target.value)}
                    placeholder="Optional internal note or delivery instruction…"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setEditForm(null);
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={updateMutation.isPending} className="btn-primary">
                  <Save className="h-4 w-4" />
                  {updateMutation.isPending ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
