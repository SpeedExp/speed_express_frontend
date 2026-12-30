'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Ban, Plus, Search, Truck, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { FieldError, RequiredMark } from '@/components/FieldError';
import {
  hasErrors,
  inputErrorClass,
  isValidPhone,
  isValidPincode,
  type FieldErrors,
} from '@/lib/validation';
import { formatCurrency, formatDate, formatWeight } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

interface OrderItem {
  _id: string;
  orderNumber: string;
  status: string;
  paymentMode: 'prepaid' | 'cod';
  orderValue: number;
  customer: { name: string; phone: string; city: string; state: string; pincode: string };
  packageDetails: {
    chargedWeightGrams: number;
    weightGrams: number;
    lengthCm: number;
    breadthCm: number;
    heightCm: number;
  };
  items: Array<{ name: string; quantity: number }>;
  createdAt: string;
}

interface RateQuote {
  courierCode: string;
  courierName: string;
  serviceName: string;
  mode: 'air' | 'surface';
  courierCategory: 'by_road' | 'by_air' | 'premium';
  availableShipmentTypes: Array<'document' | '1_5_kg' | '1_kg'>;
  useBarcodeInventory: boolean;
  estimatedDays: number;
  totalCharge: number;
  rating: number;
  features: string[];
}

interface BarcodeAvailItem {
  courierCategory: 'by_road' | 'by_air' | 'premium';
  shipmentType: 'document' | '1_5_kg' | '1_kg';
  available: number;
  sharedAvailable?: number;
  byCourier?: Record<string, number>;
}

const INITIAL_FORM = {
  customerName: '',
  customerPhone: '',
  addressLine1: '',
  city: '',
  state: '',
  pincode: '',
  itemName: '',
  orderValue: '999',
  paymentMode: 'prepaid' as 'prepaid' | 'cod',
  weightGrams: '500',
  lengthCm: '20',
  breadthCm: '15',
  heightCm: '8',
};

export default function OrdersPage() {
  const qc = useQueryClient();
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [bookingOrder, setBookingOrder] = useState<OrderItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OrderItem | null>(null);
  const [quotes, setQuotes] = useState<RateQuote[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'by_road' | 'by_air' | 'premium'>('by_road');
  const [selectedShipmentType, setSelectedShipmentType] = useState<'document' | '1_5_kg' | '1_kg'>('document');
  const [loadingRates, setLoadingRates] = useState(false);

  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors<keyof typeof INITIAL_FORM>>({});

  const updateField = (field: keyof typeof INITIAL_FORM, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const { data: pickups } = useQuery({
    queryKey: ['pickup-addresses'],
    queryFn: async () =>
      (await api.get<{ items: Array<{ pincode: string; isDefault: boolean }> }>('/organizations/pickup-addresses'))
        .data.items,
  });

  const { data: barcodeAvailability, refetch: refetchBarcodes } = useQuery({
    queryKey: ['barcode-availability'],
    queryFn: async () => (await api.get<{ items: BarcodeAvailItem[] }>('/couriers/barcode-availability')).data.items,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const getAvailableCount = (
    cat: 'by_road' | 'by_air' | 'premium',
    type: 'document' | '1_5_kg' | '1_kg',
    courierCode?: string,
  ) => {
    const bucket = barcodeAvailability?.find(
      (b) => b.courierCategory === cat && b.shipmentType === type,
    );
    if (!bucket) return 0;
    if (courierCode && bucket.byCourier !== undefined) {
      const code = courierCode.toLowerCase();
      return (bucket.byCourier[code] ?? 0) + (bucket.sharedAvailable ?? 0);
    }
    return bucket.available ?? 0;
  };

  const { data: orders, isLoading } = useQuery({
    queryKey: ['orders', search],
    queryFn: async () => {
      const qs = search ? `?search=${encodeURIComponent(search)}` : '';
      return (await api.get<OrderItem[]>(`/orders${qs}`)).data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      api.post('/orders', {
        paymentMode: form.paymentMode,
        orderValue: Number(form.orderValue),
        codAmount: form.paymentMode === 'cod' ? Number(form.orderValue) : 0,
        customer: {
          name: form.customerName.trim(),
          phone: form.customerPhone.trim(),
          addressLine1: form.addressLine1.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim(),
        },
        items: [{ name: form.itemName.trim(), quantity: 1, unitPrice: Number(form.orderValue) }],
        weightGrams: Number(form.weightGrams),
        lengthCm: Number(form.lengthCm),
        breadthCm: Number(form.breadthCm),
        heightCm: Number(form.heightCm),
      }),
    onSuccess: () => {
      toast.success('Order created and ready to ship!');
      setShowCreate(false);
      setForm(INITIAL_FORM);
      setErrors({});
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not create order'),
  });

  const validateAndCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const next: FieldErrors<keyof typeof INITIAL_FORM> = {};

    if (!form.customerName.trim()) next.customerName = 'Customer name is required';
    if (!form.customerPhone.trim()) next.customerPhone = 'Phone number is required';
    else if (!isValidPhone(form.customerPhone)) next.customerPhone = 'Enter a valid 10-digit phone';

    if (!form.addressLine1.trim() || form.addressLine1.trim().length < 4) {
      next.addressLine1 = 'Enter full street address (min 4 chars)';
    }
    if (!form.city.trim()) next.city = 'City is required';
    if (!form.state.trim()) next.state = 'State is required';
    if (!isValidPincode(form.pincode)) next.pincode = 'Enter a 6-digit pincode';

    if (!form.itemName.trim()) next.itemName = 'Product name is required';
    if (!Number(form.orderValue) || Number(form.orderValue) < 1) {
      next.orderValue = 'Value must be at least ₹1';
    }
    if (!Number(form.weightGrams) || Number(form.weightGrams) < 50) {
      next.weightGrams = 'Min 50 g';
    }
    if (Number(form.lengthCm) < 1) next.lengthCm = 'Min 1 cm';
    if (Number(form.breadthCm) < 1) next.breadthCm = 'Min 1 cm';
    if (Number(form.heightCm) < 1) next.heightCm = 'Min 1 cm';

    setErrors(next);
    if (hasErrors(next)) {
      toast.error('Please fill all required order fields correctly');
      return;
    }
    createMutation.mutate();
  };

  const cancelMutation = useMutation({
    mutationFn: async (orderId: string) => api.post(`/orders/${orderId}/cancel`),
    onSuccess: () => {
      toast.success('Order cancelled');
      setCancelTarget(null);
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not cancel order'),
  });

  const openBookModal = async (order: OrderItem) => {
    setBookingOrder(order);
    const charged = order.packageDetails.chargedWeightGrams;
    // Auto-select matching shipment type slab based on billed weight
    setSelectedShipmentType(charged <= 500 ? 'document' : charged <= 1000 ? '1_kg' : '1_5_kg');
    setQuotes([]);
    setLoadingRates(true);
    refetchBarcodes();
    try {
      const defaultPickupPin =
        pickups?.find((p) => p.isDefault)?.pincode || pickups?.[0]?.pincode || '400072';
      const res = await api.post<{ rates: RateQuote[] }>('/couriers/rates', {
        pickupPincode: defaultPickupPin,
        deliveryPincode: order.customer.pincode,
        weightGrams: order.packageDetails.weightGrams,
        lengthCm: order.packageDetails.lengthCm,
        breadthCm: order.packageDetails.breadthCm,
        heightCm: order.packageDetails.heightCm,
        paymentMode: order.paymentMode,
        declaredValue: order.orderValue,
      });
      setQuotes(res.data.rates);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not fetch rates');
    } finally {
      setLoadingRates(false);
    }
  };

  const bookMutation = useMutation({
    mutationFn: async ({
      orderId,
      courierCode,
      courierCategory,
      shipmentType,
    }: {
      orderId: string;
      courierCode: string;
      courierCategory: 'by_road' | 'by_air' | 'premium';
      shipmentType: 'document' | '1_5_kg' | '1_kg';
    }) => api.post<{ awb: string }>('/shipments/book', { orderId, courierCode, courierCategory, shipmentType }),
    onSuccess: (res) => {
      toast.success(`Shipment booked! Assigned Barcode/AWB: ${res.data.awb}`);
      setBookingOrder(null);
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['shipments'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['barcode-availability'] });
      fetchMe();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Booking failed'),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-brand-950">Orders</h2>
          <p className="text-xs text-slate-500">Manage customer orders and book courier AWBs.</p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Create Order
        </button>
      </div>

      <div className="surface-card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order number, customer, city or pincode…"
            className="input-field pl-10"
          />
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Package</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    Loading orders…
                  </td>
                </tr>
              )}
              {orders?.map((o) => (
                <tr key={o._id} className="hover:bg-brand-50/30">
                  <td className="px-5 py-3.5">
                    <p className="font-mono text-xs font-bold text-brand-900">{o.orderNumber}</p>
                    <p className="text-xs text-slate-500">{formatDate(o.createdAt)}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">{o.customer.name}</p>
                    <p className="text-xs text-slate-500">
                      {o.customer.city} ({o.customer.pincode})
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    <p className="font-medium text-slate-800">{o.items[0]?.name || 'Parcel'}</p>
                    <p>{formatWeight(o.packageDetails.chargedWeightGrams)} charged</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-brand-950">{formatCurrency(o.orderValue)}</p>
                    <StatusBadge status={o.paymentMode} className="mt-1" />
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {o.status === 'ready_to_ship' ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openBookModal(o)}
                          className="btn-primary py-1.5 text-xs"
                        >
                          <Truck className="h-3.5 w-3.5" /> Ship Now
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancelTarget(o)}
                          title="Cancel Order"
                          className="btn-secondary border-rose-200 px-2.5 py-1.5 text-xs text-rose-600 hover:bg-rose-50"
                        >
                          <Ban className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {!isLoading && (!orders || orders.length === 0) && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                    No orders found. Click <strong>Create Order</strong> to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Order Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-brand-950">Create New Order</h3>
              <button
                type="button"
                onClick={() => {
                  setShowCreate(false);
                  setErrors({});
                }}
                className="rounded-lg p-1 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form noValidate onSubmit={validateAndCreate} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label-text">
                    Customer Name <RequiredMark />
                  </label>
                  <input
                    className={`input-field ${inputErrorClass(errors.customerName)}`}
                    value={form.customerName}
                    onChange={(e) => updateField('customerName', e.target.value)}
                  />
                  <FieldError message={errors.customerName} />
                </div>
                <div>
                  <label className="label-text">
                    Phone <RequiredMark />
                  </label>
                  <input
                    className={`input-field ${inputErrorClass(errors.customerPhone)}`}
                    value={form.customerPhone}
                    onChange={(e) => updateField('customerPhone', e.target.value)}
                    placeholder="9876543210"
                  />
                  <FieldError message={errors.customerPhone} />
                </div>
              </div>
              <div>
                <label className="label-text">
                  Delivery Address <RequiredMark />
                </label>
                <input
                  className={`input-field ${inputErrorClass(errors.addressLine1)}`}
                  value={form.addressLine1}
                  onChange={(e) => updateField('addressLine1', e.target.value)}
                />
                <FieldError message={errors.addressLine1} />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label-text">
                    City <RequiredMark />
                  </label>
                  <input
                    className={`input-field ${inputErrorClass(errors.city)}`}
                    value={form.city}
                    onChange={(e) => updateField('city', e.target.value)}
                  />
                  <FieldError message={errors.city} />
                </div>
                <div>
                  <label className="label-text">
                    State <RequiredMark />
                  </label>
                  <input
                    className={`input-field ${inputErrorClass(errors.state)}`}
                    value={form.state}
                    onChange={(e) => updateField('state', e.target.value)}
                  />
                  <FieldError message={errors.state} />
                </div>
                <div>
                  <label className="label-text">
                    Pincode <RequiredMark />
                  </label>
                  <input
                    maxLength={6}
                    className={`input-field ${inputErrorClass(errors.pincode)}`}
                    value={form.pincode}
                    onChange={(e) => updateField('pincode', e.target.value.replace(/\D/g, ''))}
                  />
                  <FieldError message={errors.pincode} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="label-text">
                    Product Name <RequiredMark />
                  </label>
                  <input
                    className={`input-field ${inputErrorClass(errors.itemName)}`}
                    value={form.itemName}
                    onChange={(e) => updateField('itemName', e.target.value)}
                  />
                  <FieldError message={errors.itemName} />
                </div>
                <div>
                  <label className="label-text">
                    Value (₹) <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min={1}
                    className={`input-field ${inputErrorClass(errors.orderValue)}`}
                    value={form.orderValue}
                    onChange={(e) => updateField('orderValue', e.target.value)}
                  />
                  <FieldError message={errors.orderValue} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="label-text">Mode</label>
                  <select
                    className="input-field"
                    value={form.paymentMode}
                    onChange={(e) => updateField('paymentMode', e.target.value)}
                  >
                    <option value="prepaid">Prepaid</option>
                    <option value="cod">COD</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">
                    Weight (g) <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min={50}
                    className={`input-field ${inputErrorClass(errors.weightGrams)}`}
                    value={form.weightGrams}
                    onChange={(e) => updateField('weightGrams', e.target.value)}
                  />
                  <FieldError message={errors.weightGrams} />
                </div>
                <div>
                  <label className="label-text">
                    L × B (cm) <RequiredMark />
                  </label>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      min={1}
                      className={`input-field px-2 ${inputErrorClass(errors.lengthCm)}`}
                      value={form.lengthCm}
                      onChange={(e) => updateField('lengthCm', e.target.value)}
                    />
                    <input
                      type="number"
                      min={1}
                      className={`input-field px-2 ${inputErrorClass(errors.breadthCm)}`}
                      value={form.breadthCm}
                      onChange={(e) => updateField('breadthCm', e.target.value)}
                    />
                  </div>
                  <FieldError message={errors.lengthCm || errors.breadthCm} />
                </div>
                <div>
                  <label className="label-text">
                    Height (cm) <RequiredMark />
                  </label>
                  <input
                    type="number"
                    min={1}
                    className={`input-field ${inputErrorClass(errors.heightCm)}`}
                    value={form.heightCm}
                    onChange={(e) => updateField('heightCm', e.target.value)}
                  />
                  <FieldError message={errors.heightCm} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreate(false);
                    setErrors({});
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={createMutation.isPending} className="btn-primary">
                  {createMutation.isPending ? 'Creating…' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Book Courier Modal */}
      {bookingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-brand-950">Select Courier Partner</h3>
                <p className="text-xs text-slate-500">
                  Order {bookingOrder.orderNumber} → {bookingOrder.customer.city} ({bookingOrder.customer.pincode})
                </p>
              </div>
              <button type="button" onClick={() => setBookingOrder(null)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 grid gap-3 rounded-xl border border-brand-100 bg-brand-50/50 p-3.5 sm:grid-cols-2">
              <div>
                <label className="label-text">Courier Category *</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {([
                    { v: 'by_road', l: 'By Road' },
                    { v: 'by_air', l: 'By Air' },
                    { v: 'premium', l: 'Premium' },
                  ] as const).map((c) => (
                    <button
                      key={c.v}
                      type="button"
                      onClick={() => setSelectedCategory(c.v)}
                      className={`rounded-lg px-2 py-2 text-xs font-bold transition ${
                        selectedCategory === c.v
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-brand-50'
                      }`}
                    >
                      {c.l}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label-text">Shipment Type *</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {([
                    { v: 'document', l: 'Document' },
                    { v: '1_5_kg', l: '1/5 KG' },
                    { v: '1_kg', l: '1 KG' },
                  ] as const).map((t) => (
                    <button
                      key={t.v}
                      type="button"
                      onClick={() => setSelectedShipmentType(t.v)}
                      className={`rounded-lg px-2 py-2 text-xs font-bold transition ${
                        selectedShipmentType === t.v
                          ? 'bg-brand-900 text-white shadow-sm'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-brand-50'
                      }`}
                    >
                      {t.l}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2 flex items-center justify-between text-xs pt-1">
                <span className="text-slate-600">
                  Barcode pool for this selection:
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-bold ${
                    getAvailableCount(selectedCategory, selectedShipmentType) > 0
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {getAvailableCount(selectedCategory, selectedShipmentType) > 0
                    ? `${getAvailableCount(selectedCategory, selectedShipmentType)} barcode(s) available`
                    : 'Out of stock — contact admin to import Excel'}
                </span>
              </div>
            </div>

            {loadingRates ? (
              <div className="py-10 text-center text-sm text-brand-700">Comparing live courier rates…</div>
            ) : (
              <div className="space-y-3">
                {quotes
                  .filter(
                    (q) =>
                      (q.courierCategory || (q.mode === 'air' ? 'by_air' : 'by_road')) === selectedCategory &&
                      (!q.availableShipmentTypes || q.availableShipmentTypes.includes(selectedShipmentType)),
                  )
                  .map((q) => {
                    const courierStock = getAvailableCount(
                      selectedCategory,
                      selectedShipmentType,
                      q.courierCode,
                    );
                    const outOfStock = q.useBarcodeInventory !== false && courierStock === 0;
                    return (
                      <div
                        key={q.courierCode}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-brand-400 hover:bg-brand-50/30 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-brand-950">{q.serviceName}</span>
                            <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">
                              {q.mode}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            Est. {q.estimatedDays} day(s) • Rating ★ {q.rating} •{' '}
                            {q.useBarcodeInventory !== false && (
                              <span className={courierStock > 0 ? 'font-semibold text-emerald-700' : 'font-semibold text-rose-600'}>
                                {courierStock} barcode{courierStock === 1 ? '' : 's'} left
                              </span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-4 sm:justify-end">
                          <div className="text-right">
                            <p className="text-lg font-extrabold text-brand-950">
                              {formatCurrency(q.totalCharge)}
                            </p>
                            <p className="text-[10px] text-slate-400">Incl. GST</p>
                          </div>
                          <button
                            type="button"
                            disabled={bookMutation.isPending || outOfStock}
                            onClick={() =>
                              bookMutation.mutate({
                                orderId: bookingOrder._id,
                                courierCode: q.courierCode,
                                courierCategory: selectedCategory,
                                shipmentType: selectedShipmentType,
                              })
                            }
                            className="btn-primary py-2 text-xs"
                          >
                            {outOfStock ? 'No Barcodes' : 'Book AWB'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                {quotes.filter(
                  (q) =>
                    (q.courierCategory || (q.mode === 'air' ? 'by_air' : 'by_road')) === selectedCategory &&
                    (!q.availableShipmentTypes || q.availableShipmentTypes.includes(selectedShipmentType)),
                ).length === 0 && (
                  <p className="rounded-xl border border-slate-200 p-6 text-center text-xs text-slate-500">
                    No active courier configured for this Category &amp; Shipment Type yet. Try another category or configure one in Admin → Rate &amp; Markup Rules.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel order ${cancelTarget?.orderNumber ?? ''}?`}
        description="This order will be marked as cancelled and cannot be shipped until recreated."
        confirmLabel="Cancel Order"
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
