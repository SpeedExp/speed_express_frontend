'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Search, Truck, X } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrency, formatDate, formatWeight } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

interface OrderItem {
  _id: string;
  orderNumber: string;
  status: string;
  paymentMode: 'prepaid' | 'cod';
  orderValue: number;
  customer: { name: string; phone: string; city: string; state: string; pincode: string };
  packageDetails: { chargedWeightGrams: number; weightGrams: number; lengthCm: number; breadthCm: number; heightCm: number };
  items: Array<{ name: string; quantity: number }>;
  createdAt: string;
}

interface RateQuote {
  courierCode: string;
  courierName: string;
  serviceName: string;
  mode: 'air' | 'surface';
  estimatedDays: number;
  totalCharge: number;
  rating: number;
  features: string[];
}

export default function OrdersPage() {
  const qc = useQueryClient();
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [bookingOrder, setBookingOrder] = useState<OrderItem | null>(null);
  const [quotes, setQuotes] = useState<RateQuote[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);

  const [form, setForm] = useState({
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
  });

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
          name: form.customerName,
          phone: form.customerPhone,
          addressLine1: form.addressLine1,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
        },
        items: [{ name: form.itemName, quantity: 1, unitPrice: Number(form.orderValue) }],
        weightGrams: Number(form.weightGrams),
        lengthCm: Number(form.lengthCm),
        breadthCm: Number(form.breadthCm),
        heightCm: Number(form.heightCm),
      }),
    onSuccess: () => {
      toast.success('Order created and ready to ship!');
      setShowCreate(false);
      setForm({
        customerName: '',
        customerPhone: '',
        addressLine1: '',
        city: '',
        state: '',
        pincode: '',
        itemName: '',
        orderValue: '999',
        paymentMode: 'prepaid',
        weightGrams: '500',
        lengthCm: '20',
        breadthCm: '15',
        heightCm: '8',
      });
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not create order'),
  });

  const openBookModal = async (order: OrderItem) => {
    setBookingOrder(order);
    setQuotes([]);
    setLoadingRates(true);
    try {
      const res = await api.post<{ rates: RateQuote[] }>('/couriers/rates', {
        pickupPincode: '400053',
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
    mutationFn: async ({ orderId, courierCode }: { orderId: string; courierCode: string }) =>
      api.post<{ awb: string }>('/shipments/book', { orderId, courierCode }),
    onSuccess: (res) => {
      toast.success(`Shipment booked! AWB: ${res.data.awb}`);
      setBookingOrder(null);
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['shipments'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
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
                      <button
                        type="button"
                        onClick={() => openBookModal(o)}
                        className="btn-primary py-1.5 text-xs"
                      >
                        <Truck className="h-3.5 w-3.5" /> Ship Now
                      </button>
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
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label-text">Customer Name</label>
                  <input required className="input-field" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} />
                </div>
                <div>
                  <label className="label-text">Phone</label>
                  <input required className="input-field" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} placeholder="9876543210" />
                </div>
              </div>
              <div>
                <label className="label-text">Delivery Address</label>
                <input required className="input-field" value={form.addressLine1} onChange={(e) => setForm({ ...form, addressLine1: e.target.value })} />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="label-text">City</label>
                  <input required className="input-field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </div>
                <div>
                  <label className="label-text">State</label>
                  <input required className="input-field" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                </div>
                <div>
                  <label className="label-text">Pincode</label>
                  <input required maxLength={6} className="input-field" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value.replace(/\D/g, '') })} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="label-text">Product Name</label>
                  <input required className="input-field" value={form.itemName} onChange={(e) => setForm({ ...form, itemName: e.target.value })} />
                </div>
                <div>
                  <label className="label-text">Value (₹)</label>
                  <input required type="number" min={1} className="input-field" value={form.orderValue} onChange={(e) => setForm({ ...form, orderValue: e.target.value })} />
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="label-text">Mode</label>
                  <select className="input-field" value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value as 'prepaid' | 'cod' })}>
                    <option value="prepaid">Prepaid</option>
                    <option value="cod">COD</option>
                  </select>
                </div>
                <div>
                  <label className="label-text">Weight (g)</label>
                  <input required type="number" min={50} className="input-field" value={form.weightGrams} onChange={(e) => setForm({ ...form, weightGrams: e.target.value })} />
                </div>
                <div>
                  <label className="label-text">L × B (cm)</label>
                  <div className="flex gap-1">
                    <input required type="number" min={1} className="input-field px-2" value={form.lengthCm} onChange={(e) => setForm({ ...form, lengthCm: e.target.value })} />
                    <input required type="number" min={1} className="input-field px-2" value={form.breadthCm} onChange={(e) => setForm({ ...form, breadthCm: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="label-text">Height (cm)</label>
                  <input required type="number" min={1} className="input-field" value={form.heightCm} onChange={(e) => setForm({ ...form, heightCm: e.target.value })} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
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

            {loadingRates ? (
              <div className="py-10 text-center text-sm text-brand-700">Comparing live courier rates…</div>
            ) : (
              <div className="space-y-3">
                {quotes.map((q) => (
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
                        Est. {q.estimatedDays} day(s) • Rating ★ {q.rating} • {q.features.join(' · ')}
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
                        disabled={bookMutation.isPending}
                        onClick={() =>
                          bookMutation.mutate({
                            orderId: bookingOrder._id,
                            courierCode: q.courierCode,
                          })
                        }
                        className="btn-primary py-2 text-xs"
                      >
                        Book AWB
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
