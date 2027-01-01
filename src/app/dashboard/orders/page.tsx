'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertCircle,
  Ban,
  Boxes,
  CheckCircle2,
  Eye,
  FileText,
  Info,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Printer,
  Search,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { BarcodeSvg } from '@/components/BarcodeSvg';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CustomSelect } from '@/components/CustomSelect';
import { FieldError, RequiredMark } from '@/components/FieldError';
import { OrderTagsInput, mergeTagsWithDraft } from '@/components/OrderTagsInput';
import {
  hasErrors,
  inputErrorClass,
  isValidPhone,
  isValidPincode,
  type FieldErrors,
} from '@/lib/validation';
import { formatCurrency, formatDate, formatWeight } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

type CourierCategory = 'by_road' | 'by_air' | 'premium';
type ShipmentType = 'document' | '1_5_kg' | '1_kg';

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

interface PickupAddress {
  _id: string;
  label: string;
  contactName: string;
  phone: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

interface PopulatedShipment {
  _id?: string;
  awb: string;
  status: string;
  serviceName: string;
  courierName?: string;
  shippingCharge?: number;
  codCharge?: number;
  gstAmount?: number;
  totalCharge?: number;
  numberOfBoxes?: number;
  pieceAwbs?: string[];
  tags?: string[];
}

interface OrderItem {
  _id: string;
  orderNumber: string;
  status: string;
  paymentMode: 'prepaid' | 'cod';
  courierCategory?: CourierCategory;
  shipmentType?: ShipmentType;
  tags?: string[];
  numberOfBoxes?: number;
  eWayBillNumber?: string;
  notes?: string;
  shipmentId?: PopulatedShipment | string | null;
  orderValue: number;
  customer: {
    name: string;
    phone: string;
    email?: string;
    addressLine1: string;
    city: string;
    state: string;
    pincode: string;
  };
  packageDetails: {
    chargedWeightGrams: number;
    weightGrams: number;
    lengthCm: number;
    breadthCm: number;
    heightCm: number;
  };
  items: Array<{ name: string; sku?: string; hsnCode?: string; quantity: number; unitPrice?: number }>;
  createdAt: string;
}

interface RateQuote {
  courierCode: string;
  courierName: string;
  serviceName: string;
  mode: 'air' | 'surface';
  courierCategory: CourierCategory;
  availableShipmentTypes: ShipmentType[];
  useBarcodeInventory: boolean;
  estimatedDays: number;
  totalCharge: number;
  rating: number;
  serviceable: boolean;
}

interface BarcodeAvailItem {
  courierCategory: CourierCategory;
  shipmentType: ShipmentType;
  available: number;
  sharedAvailable?: number;
  byCourier?: Record<string, number>;
}

function getPopulatedShipment(order: OrderItem): PopulatedShipment | null {
  if (!order.shipmentId || typeof order.shipmentId === 'string') return null;
  return order.shipmentId;
}

function canUserEditOrder(order: OrderItem): boolean {
  return !order.shipmentId && (order.status === 'pending' || order.status === 'ready_to_ship');
}

function getEditLockReason(order: OrderItem): string {
  if (order.status === 'booked' || order.shipmentId) {
    return 'Already booked — cancel shipment first or contact admin';
  }
  if (order.status === 'delivered') return 'Delivered orders cannot be edited';
  if (order.status === 'cancelled') return 'Cancelled orders cannot be edited';
  return 'Order is locked from editing';
}

/** Standard Indian courier volumetric weight (divisor 5000 cm³/kg), rounded to 500 g slab. */
function computeWeightBreakdown(
  actualGramsRaw: number,
  lengthRaw: number,
  breadthRaw: number,
  heightRaw: number,
) {
  const actualGrams = Math.max(0, Number.isFinite(actualGramsRaw) ? actualGramsRaw : 0);
  const l = Math.max(0, Number.isFinite(lengthRaw) ? lengthRaw : 0);
  const b = Math.max(0, Number.isFinite(breadthRaw) ? breadthRaw : 0);
  const h = Math.max(0, Number.isFinite(heightRaw) ? heightRaw : 0);
  const volumeCm3 = l * b * h;
  const volGrams =
    volumeCm3 > 0 ? Math.max(1, Math.ceil((volumeCm3 * 1000) / 5000 - 1e-9)) : 0;
  const rawMax = Math.max(actualGrams, volGrams);
  const billedGrams =
    rawMax > 0 ? Math.max(500, Math.ceil(rawMax / 500 - 1e-9) * 500) : 500;
  return {
    actualGrams,
    volumeCm3,
    volGrams,
    billedGrams,
    isVolHigher: volGrams > actualGrams && volGrams > 0,
  };
}

function inferShipmentType(chargedWeightGrams: number): ShipmentType {
  if (chargedWeightGrams <= 500) return 'document';
  if (chargedWeightGrams <= 1000) return '1_kg';
  return '1_5_kg';
}

const INITIAL_FORM = {
  customerName: '',
  customerPhone: '',
  addressLine1: '',
  city: '',
  state: '',
  pincode: '',
  itemName: '',
  itemSku: '',
  itemHsn: '',
  orderValue: '999',
  eWayBillNumber: '',
  paymentMode: 'prepaid' as 'prepaid' | 'cod',
  courierCategory: 'by_road' as CourierCategory,
  shipmentType: 'document' as ShipmentType,
  weightGrams: '500',
  lengthCm: '20',
  breadthCm: '15',
  heightCm: '8',
  numberOfBoxes: '1',
  notes: '',
};

const INITIAL_WAREHOUSE = {
  label: 'Main Warehouse',
  contactName: '',
  phone: '',
  addressLine1: '',
  city: 'Mumbai',
  state: 'Maharashtra',
  pincode: '400072',
};

type FormFieldKey = keyof typeof INITIAL_FORM;
type WarehouseFieldKey = keyof typeof INITIAL_WAREHOUSE;

export default function OrdersPage() {
  const qc = useQueryClient();
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const [search, setSearch] = useState('');

  // Create / Edit Order modal state (NO courier partner selection here)
  const [showModal, setShowModal] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderItem | null>(null);
  const [shipmentTypeManuallySet, setShipmentTypeManuallySet] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState('');
  const [errors, setErrors] = useState<FieldErrors<FormFieldKey>>({});

  // Ship Now modal state (Pick Warehouse + Category/Type + Choose Courier Partner -> Book)
  const [shipOrder, setShipOrder] = useState<OrderItem | null>(null);
  const [selectedPickupId, setSelectedPickupId] = useState('');
  const [shipCategory, setShipCategory] = useState<CourierCategory>('by_road');
  const [shipType, setShipType] = useState<ShipmentType>('document');
  const [selectedCourierCode, setSelectedCourierCode] = useState('');
  const [shipQuotes, setShipQuotes] = useState<RateQuote[]>([]);
  const [loadingRates, setLoadingRates] = useState(false);
  const [shipError, setShipError] = useState('');

  // Inline quick-add warehouse inside Ship Now
  const [showAddWarehouse, setShowAddWarehouse] = useState(false);
  const [whForm, setWhForm] = useState(INITIAL_WAREHOUSE);
  const [whErrors, setWhErrors] = useState<FieldErrors<WarehouseFieldKey>>({});

  const [cancelTarget, setCancelTarget] = useState<OrderItem | null>(null);
  const [viewOrder, setViewOrder] = useState<OrderItem | null>(null);

  const weightCalc = computeWeightBreakdown(
    Number(form.weightGrams) || 0,
    Number(form.lengthCm) || 0,
    Number(form.breadthCm) || 0,
    Number(form.heightCm) || 0,
  );

  const updateField = <K extends FormFieldKey>(field: K, value: (typeof INITIAL_FORM)[K]) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (
        !shipmentTypeManuallySet &&
        (field === 'weightGrams' ||
          field === 'lengthCm' ||
          field === 'breadthCm' ||
          field === 'heightCm')
      ) {
        const calc = computeWeightBreakdown(
          Number(next.weightGrams) || 0,
          Number(next.lengthCm) || 0,
          Number(next.breadthCm) || 0,
          Number(next.heightCm) || 0,
        );
        next.shipmentType = inferShipmentType(calc.billedGrams);
      }
      return next;
    });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const { data: pickups = [], isLoading: loadingPickups, refetch: refetchPickups } = useQuery({
    queryKey: ['pickup-addresses'],
    queryFn: async () =>
      (await api.get<{ items: PickupAddress[] }>('/organizations/pickup-addresses')).data.items,
  });

  const { data: barcodeAvailability, refetch: refetchBarcodes } = useQuery({
    queryKey: ['barcode-availability'],
    queryFn: async () =>
      (await api.get<{ items: BarcodeAvailItem[] }>('/couriers/barcode-availability')).data.items,
    staleTime: 0,
    refetchOnMount: 'always',
  });

  const getAvailableCount = (
    cat: CourierCategory,
    type: ShipmentType,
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

  // Fetch courier rates whenever Ship Now modal is open & warehouse pincode changes
  const activePickup =
    pickups.find((p) => p._id === selectedPickupId) ??
    pickups.find((p) => p.isDefault) ??
    pickups[0] ??
    null;

  useEffect(() => {
    if (!shipOrder) return;
    if (!activePickup) {
      setShipQuotes([]);
      setShowAddWarehouse(true);
      return;
    }

    let cancelled = false;
    setLoadingRates(true);
    setShipError('');
    api
      .post<{ rates: RateQuote[] }>('/couriers/rates', {
        pickupPincode: activePickup.pincode,
        deliveryPincode: shipOrder.customer.pincode,
        weightGrams: shipOrder.packageDetails.weightGrams,
        lengthCm: shipOrder.packageDetails.lengthCm,
        breadthCm: shipOrder.packageDetails.breadthCm,
        heightCm: shipOrder.packageDetails.heightCm,
        paymentMode: shipOrder.paymentMode,
        declaredValue: shipOrder.orderValue,
      })
      .then((res) => {
        if (!cancelled) setShipQuotes(res.data.rates ?? []);
      })
      .catch((err) => {
        if (!cancelled) {
          setShipQuotes([]);
          setShipError(err instanceof Error ? err.message : 'Could not fetch courier rates');
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRates(false);
      });

    return () => {
      cancelled = true;
    };
  }, [shipOrder, activePickup?._id, activePickup?.pincode]);

  const matchingShipPartners = shipQuotes.filter(
    (q) =>
      (q.courierCategory || (q.mode === 'air' ? 'by_air' : 'by_road')) === shipCategory &&
      (!q.availableShipmentTypes?.length || q.availableShipmentTypes.includes(shipType)),
  );

  // Keep selectedCourierCode valid when category/type changes
  useEffect(() => {
    if (!shipOrder) return;
    if (matchingShipPartners.length === 0) {
      if (selectedCourierCode) setSelectedCourierCode('');
      return;
    }
    const stillValid = matchingShipPartners.some((p) => p.courierCode === selectedCourierCode);
    if (!stillValid) {
      setSelectedCourierCode(matchingShipPartners[0].courierCode);
    }
  }, [shipOrder, matchingShipPartners, selectedCourierCode]);

  const closeOrderModal = () => {
    setShowModal(false);
    setEditingOrder(null);
    setForm(INITIAL_FORM);
    setTags([]);
    setTagDraft('');
    setErrors({});
    setShipmentTypeManuallySet(false);
  };

  const openCreateModal = () => {
    setEditingOrder(null);
    setForm(INITIAL_FORM);
    setTags([]);
    setTagDraft('');
    setErrors({});
    setShipmentTypeManuallySet(false);
    setShowModal(true);
    refetchBarcodes();
  };

  const openEditModal = (order: OrderItem) => {
    if (!canUserEditOrder(order)) {
      toast.error(getEditLockReason(order));
      return;
    }
    setEditingOrder(order);
    setShipmentTypeManuallySet(true);
    setErrors({});
    setTags(order.tags ?? []);
    setTagDraft('');
    setForm({
      customerName: order.customer.name,
      customerPhone: order.customer.phone.replace(/\D/g, '').slice(-10),
      addressLine1: order.customer.addressLine1,
      city: order.customer.city,
      state: order.customer.state,
      pincode: order.customer.pincode,
      itemName: order.items[0]?.name ?? 'Parcel',
      itemSku: order.items[0]?.sku ?? '',
      itemHsn: order.items[0]?.hsnCode ?? '',
      orderValue: String(order.orderValue),
      eWayBillNumber: order.eWayBillNumber ?? '',
      paymentMode: order.paymentMode,
      courierCategory: order.courierCategory ?? 'by_road',
      shipmentType:
        order.shipmentType ?? inferShipmentType(order.packageDetails.chargedWeightGrams),
      weightGrams: String(order.packageDetails.weightGrams),
      lengthCm: String(order.packageDetails.lengthCm),
      breadthCm: String(order.packageDetails.breadthCm),
      heightCm: String(order.packageDetails.heightCm),
      numberOfBoxes: String(Math.max(1, order.numberOfBoxes ?? 1)),
      notes: order.notes ?? '',
    });
    setShowModal(true);
    refetchBarcodes();
  };

  const openShipNowModal = (order: OrderItem) => {
    setShipOrder(order);
    setShipCategory(order.courierCategory ?? 'by_road');
    setShipType(
      order.shipmentType ?? inferShipmentType(order.packageDetails.chargedWeightGrams),
    );
    setSelectedCourierCode('');
    setShipError('');
    setShipQuotes([]);
    const defaultWh = pickups.find((p) => p.isDefault) ?? pickups[0];
    setSelectedPickupId(defaultWh?._id ?? '');
    setShowAddWarehouse(!defaultWh && !loadingPickups);
    setWhErrors({});
    refetchPickups();
    refetchBarcodes();
  };

  const closeShipModal = () => {
    setShipOrder(null);
    setSelectedCourierCode('');
    setShipError('');
    setShowAddWarehouse(false);
    setWhErrors({});
  };

  const buildOrderPayload = () => {
    const finalTags = mergeTagsWithDraft(tags, tagDraft);
    return {
    paymentMode: form.paymentMode,
    courierCategory: form.courierCategory,
    shipmentType: form.shipmentType,
    tags: finalTags,
    numberOfBoxes: Math.max(1, Math.min(50, Math.round(Number(form.numberOfBoxes) || 1))),
    eWayBillNumber: form.eWayBillNumber.trim(),
    notes: form.notes.trim(),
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
    items: [
      {
        name: form.itemName.trim(),
        sku: form.itemSku.trim(),
        hsnCode: form.itemHsn.trim(),
        quantity: editingOrder?.items[0]?.quantity ?? 1,
        unitPrice: Number(form.orderValue),
      },
      ...(editingOrder?.items.slice(1) ?? []),
    ],
    weightGrams: Number(form.weightGrams),
    lengthCm: Number(form.lengthCm),
    breadthCm: Number(form.breadthCm),
    heightCm: Number(form.heightCm),
    };
  };

  const saveMutation = useMutation({
    mutationFn: async () =>
      editingOrder
        ? api.patch(`/orders/${editingOrder._id}`, buildOrderPayload())
        : api.post('/orders', buildOrderPayload()),
    onSuccess: () => {
      toast.success(
        editingOrder
          ? `Order ${editingOrder.orderNumber} updated successfully!`
          : 'Order created! Click Ship Now to pick a warehouse and courier partner.',
      );
      closeOrderModal();
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) =>
      toast.error(
        err instanceof Error
          ? err.message
          : editingOrder
            ? 'Could not update order'
            : 'Could not create order',
      ),
  });

  const validateAndSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const next: FieldErrors<FormFieldKey> = {};

    if (!form.customerName.trim() || form.customerName.trim().length < 2) {
      next.customerName = 'Customer name is required (min 2 chars)';
    }
    if (!form.customerPhone.trim()) next.customerPhone = 'Phone number is required';
    else if (!isValidPhone(form.customerPhone)) next.customerPhone = 'Enter a valid 10-digit phone';

    if (!form.addressLine1.trim() || form.addressLine1.trim().length < 4) {
      next.addressLine1 = 'Enter full street address (min 4 chars)';
    }
    if (!form.city.trim() || form.city.trim().length < 2) next.city = 'City is required';
    if (!form.state.trim() || form.state.trim().length < 2) next.state = 'State is required';
    if (!isValidPincode(form.pincode)) next.pincode = 'Enter a 6-digit pincode';

    if (!form.itemName.trim()) next.itemName = 'Product name is required';
    if (!Number(form.orderValue) || Number(form.orderValue) < 1) {
      next.orderValue = 'Value must be at least ₹1';
    }
    const w = Number(form.weightGrams);
    if (!w || w < 50 || w > 100000) next.weightGrams = '50 g – 100,000 g';
    const l = Number(form.lengthCm);
    if (!l || l < 1 || l > 300) next.lengthCm = '1 – 300 cm';
    const b = Number(form.breadthCm);
    if (!b || b < 1 || b > 300) next.breadthCm = '1 – 300 cm';
    const h = Number(form.heightCm);
    if (!h || h < 1 || h > 300) next.heightCm = '1 – 300 cm';
    const boxNum = Number(form.numberOfBoxes);
    if (!Number.isInteger(boxNum) || boxNum < 1 || boxNum > 50) {
      next.numberOfBoxes = '1 – 50 boxes';
    }
    if (form.eWayBillNumber.trim() && !/^\d{12}$/.test(form.eWayBillNumber.trim())) {
      next.eWayBillNumber = 'E-Way Bill must be exactly 12 digits';
    }

    setErrors(next);
    if (hasErrors(next)) {
      toast.error('Please fix the highlighted fields before saving');
      return;
    }
    saveMutation.mutate();
  };

  const addWarehouseMutation = useMutation({
    mutationFn: async () =>
      api.post<PickupAddress>('/organizations/pickup-addresses', {
        label: whForm.label.trim(),
        contactName: whForm.contactName.trim(),
        phone: whForm.phone.trim(),
        addressLine1: whForm.addressLine1.trim(),
        city: whForm.city.trim(),
        state: whForm.state.trim(),
        pincode: whForm.pincode.trim(),
        isDefault: pickups.length === 0,
      }),
    onSuccess: (res) => {
      toast.success(`Pickup warehouse "${res.data.label}" added!`);
      setSelectedPickupId(res.data._id);
      setShowAddWarehouse(false);
      setWhForm(INITIAL_WAREHOUSE);
      setWhErrors({});
      setShipError('');
      qc.invalidateQueries({ queryKey: ['pickup-addresses'] });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : 'Could not save pickup warehouse'),
  });

  const handleSaveWarehouse = (e: React.FormEvent) => {
    e.preventDefault();
    const next: FieldErrors<WarehouseFieldKey> = {};
    if (!whForm.label.trim() || whForm.label.trim().length < 2) next.label = 'Label required';
    if (!whForm.contactName.trim() || whForm.contactName.trim().length < 2) {
      next.contactName = 'Contact name required';
    }
    if (!isValidPhone(whForm.phone)) next.phone = 'Valid 10-digit phone required';
    if (!whForm.addressLine1.trim() || whForm.addressLine1.trim().length < 5) {
      next.addressLine1 = 'Full address required (min 5 chars)';
    }
    if (!whForm.city.trim()) next.city = 'City required';
    if (!whForm.state.trim()) next.state = 'State required';
    if (!isValidPincode(whForm.pincode)) next.pincode = '6-digit pincode required';

    setWhErrors(next);
    if (hasErrors(next)) return;
    addWarehouseMutation.mutate();
  };

  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!shipOrder) throw new Error('No order selected');
      return api.post<{ awb: string }>('/shipments/book', {
        orderId: shipOrder._id,
        pickupAddressId: activePickup?._id,
        courierCode: selectedCourierCode,
        courierCategory: shipCategory,
        shipmentType: shipType,
      });
    },
    onSuccess: (res) => {
      toast.success(`Shipment booked! Assigned Barcode/AWB: ${res.data.awb}`);
      closeShipModal();
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['shipments'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
      qc.invalidateQueries({ queryKey: ['barcode-availability'] });
      fetchMe();
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'Booking failed';
      setShipError(msg);
      toast.error(msg);
    },
  });

  const handleConfirmBook = () => {
    setShipError('');
    if (!activePickup) {
      setShowAddWarehouse(true);
      const msg = 'Please add a pickup warehouse address before booking shipments.';
      setShipError(msg);
      toast.error(msg);
      return;
    }
    if (!selectedCourierCode) {
      const msg = 'Please choose a courier partner to proceed with booking.';
      setShipError(msg);
      toast.error(msg);
      return;
    }
    const chosenQuote = matchingShipPartners.find((q) => q.courierCode === selectedCourierCode);
    const stock = getAvailableCount(shipCategory, shipType, selectedCourierCode);
    if (chosenQuote && chosenQuote.useBarcodeInventory !== false && stock === 0) {
      const msg = `No barcodes available for ${CATEGORY_LABELS[shipCategory]} • ${SHIPMENT_TYPE_LABELS[shipType]}. Choose another partner or ask admin to upload barcodes.`;
      setShipError(msg);
      toast.error(msg);
      return;
    }
    bookMutation.mutate();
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

  const createStock = getAvailableCount(form.courierCategory, form.shipmentType);
  const selectedPartnerObj = matchingShipPartners.find((q) => q.courierCode === selectedCourierCode);
  const selectedPartnerStock = selectedCourierCode
    ? getAvailableCount(shipCategory, shipType, selectedCourierCode)
    : 0;
  const isSelectedOutOfStock =
    Boolean(selectedPartnerObj) &&
    selectedPartnerObj?.useBarcodeInventory !== false &&
    selectedPartnerStock === 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-brand-950">Orders</h2>
          <p className="text-xs text-slate-500">
            Create orders first, then click <strong>Ship Now</strong> to pick a warehouse &amp;
            courier partner.
          </p>
        </div>
        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" /> Create Order
        </button>
      </div>

      {/* Missing Pickup Warehouse Banner */}
      {!loadingPickups && pickups.length === 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>Pickup warehouse address missing:</strong> Please add a pickup warehouse
              address before booking shipments. You can add it in Settings or directly inside{' '}
              <strong>Ship Now</strong>.
            </span>
          </div>
          <Link href="/dashboard/settings" className="btn-secondary shrink-0 py-1.5 text-xs">
            <MapPin className="h-3.5 w-3.5" /> Add Warehouse
          </Link>
        </div>
      )}

      {/* Edit Policy Hint */}
      <div className="flex items-start gap-2.5 rounded-xl border border-brand-100 bg-brand-50/60 px-4 py-2.5 text-xs text-brand-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
        <span>
          <strong>Edit rule:</strong> You can edit any order while it is{' '}
          <strong>Pending</strong> or <strong>Ready to Ship</strong>. Once an AWB is booked,
          delivered, or cancelled, details are locked — contact Admin for changes after booking.
        </span>
      </div>

      <div className="surface-card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, city, pincode or tag #…"
            className="input-field pl-10"
          />
        </div>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="whitespace-nowrap px-5 py-3">Order</th>
                <th className="whitespace-nowrap px-5 py-3">Customer</th>
                <th className="whitespace-nowrap px-5 py-3">Package &amp; Tag #</th>
                <th className="whitespace-nowrap px-5 py-3">Service</th>
                <th className="whitespace-nowrap px-5 py-3">Payment</th>
                <th className="whitespace-nowrap px-5 py-3">Status</th>
                <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading orders…
                  </td>
                </tr>
              )}
              {orders?.map((o) => {
                const cat: CourierCategory = o.courierCategory ?? 'by_road';
                const sType: ShipmentType =
                  o.shipmentType ?? inferShipmentType(o.packageDetails.chargedWeightGrams);
                const editable = canUserEditOrder(o);
                return (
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
                      <div className="mt-1 flex flex-wrap gap-1">
                        {(o.numberOfBoxes ?? 1) > 1 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            <Boxes className="h-3 w-3" /> {o.numberOfBoxes} Boxes
                          </span>
                        )}
                        {o.tags?.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-brand-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-brand-800"
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-bold text-brand-900">{CATEGORY_LABELS[cat]}</p>
                      <p className="text-[11px] text-slate-500">{SHIPMENT_TYPE_LABELS[sType]}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-brand-950">{formatCurrency(o.orderValue)}</p>
                      <StatusBadge status={o.paymentMode} className="mt-1" />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setViewOrder(o)}
                          title="View order & bill details"
                          className="btn-secondary h-8 w-8 shrink-0 p-0"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {editable ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(o)}
                              title="Edit order details"
                              className="btn-secondary h-8 w-8 shrink-0 p-0"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {o.status === 'ready_to_ship' && (
                              <button
                                type="button"
                                onClick={() => openShipNowModal(o)}
                                className="btn-primary h-8 shrink-0 whitespace-nowrap px-3 py-0 text-xs"
                              >
                                <Truck className="h-3.5 w-3.5 shrink-0" /> Ship Now
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setCancelTarget(o)}
                              title="Cancel Order"
                              className="btn-secondary h-8 w-8 shrink-0 border-rose-200 p-0 text-rose-600 hover:bg-rose-50"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <>
                            {getPopulatedShipment(o) && (
                              <Link
                                href={`/dashboard/shipments/${getPopulatedShipment(o)!.awb}/label`}
                                title="Print label slip(s)"
                                className="btn-secondary h-8 w-8 shrink-0 p-0"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </Link>
                            )}
                            <span
                              title={getEditLockReason(o)}
                              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-slate-100 px-2.5 text-[11px] font-medium text-slate-500"
                            >
                              <Lock className="h-3 w-3 shrink-0" /> Locked
                            </span>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!isLoading && (!orders || orders.length === 0) && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                    No orders found. Click <strong>Create Order</strong> to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Order Modal (NO Courier Partner picker here) */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-3 backdrop-blur-xs sm:p-4">
          <div className="light-scroll max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div>
                <h3 className="text-lg font-extrabold text-brand-950">
                  {editingOrder ? `Edit Order ${editingOrder.orderNumber}` : 'Create New Order'}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingOrder
                    ? 'Fix any wrong entry below. Changes apply immediately before AWB booking.'
                    : 'Choose category & shipment type now. You will pick your courier partner in Ship Now.'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeOrderModal}
                aria-label="Close order modal"
                className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form noValidate onSubmit={validateAndSubmitOrder} className="space-y-5 p-5 sm:p-6">
              {/* Section 1: Shipping Service */}
              <div className="space-y-3 rounded-2xl border border-brand-100 bg-brand-50/50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-brand-900">
                    1. Shipping Service
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      createStock > 0
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {createStock > 0
                      ? `${createStock} barcode${createStock === 1 ? '' : 's'} available`
                      : 'Out of stock'}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label-text">
                      Courier Category <RequiredMark />
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/80 p-1 ring-1 ring-slate-200/80">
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
                          onClick={() => updateField('courierCategory', c.v)}
                          className={`rounded-lg px-2 py-2 text-[11px] font-bold transition sm:text-xs ${
                            form.courierCategory === c.v
                              ? 'bg-brand-600 text-white shadow-sm'
                              : 'text-slate-600 hover:bg-brand-50 hover:text-brand-900'
                          }`}
                        >
                          {c.l}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="label-text">
                      Shipment Type <RequiredMark />
                    </label>
                    <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/80 p-1 ring-1 ring-slate-200/80">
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
                          onClick={() => {
                            setShipmentTypeManuallySet(true);
                            updateField('shipmentType', t.v);
                          }}
                          className={`rounded-lg px-2 py-2 text-[11px] font-bold transition sm:text-xs ${
                            form.shipmentType === t.v
                              ? 'bg-brand-900 text-white shadow-sm'
                              : 'text-slate-600 hover:bg-brand-50 hover:text-brand-900'
                          }`}
                        >
                          {t.l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Customer & Address */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-brand-900">
                  2. Customer &amp; Delivery Address
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="label-text">
                      Customer Name <RequiredMark />
                    </label>
                    <input
                      className={`input-field ${inputErrorClass(errors.customerName)}`}
                      value={form.customerName}
                      onChange={(e) => updateField('customerName', e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                    />
                    <FieldError message={errors.customerName} />
                  </div>
                  <div>
                    <label className="label-text">
                      Phone Number <RequiredMark />
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      className={`input-field font-mono ${inputErrorClass(errors.customerPhone)}`}
                      value={form.customerPhone}
                      onChange={(e) =>
                        updateField('customerPhone', e.target.value.replace(/\D/g, ''))
                      }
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
                    placeholder="House / Flat no., building, street, landmark"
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
                      placeholder="Mumbai"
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
                      placeholder="Maharashtra"
                    />
                    <FieldError message={errors.state} />
                  </div>
                  <div>
                    <label className="label-text">
                      Pincode <RequiredMark />
                    </label>
                    <input
                      inputMode="numeric"
                      maxLength={6}
                      className={`input-field font-mono ${inputErrorClass(errors.pincode)}`}
                      value={form.pincode}
                      onChange={(e) => updateField('pincode', e.target.value.replace(/\D/g, ''))}
                      placeholder="400072"
                    />
                    <FieldError message={errors.pincode} />
                  </div>
                </div>
              </div>

              {/* Section 3: Product, Package & Tags */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4">
                <p className="text-xs font-extrabold uppercase tracking-wider text-brand-900">
                  3. Product, Package &amp; Tag Number
                </p>
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className="label-text">
                      Product Name <RequiredMark />
                    </label>
                    <input
                      className={`input-field ${inputErrorClass(errors.itemName)}`}
                      value={form.itemName}
                      onChange={(e) => updateField('itemName', e.target.value)}
                      placeholder="e.g. Cotton Kurta / Documents"
                    />
                    <FieldError message={errors.itemName} />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="label-text">
                      Order Value (₹) <RequiredMark />
                    </label>
                    <input
                      type="number"
                      min={1}
                      className={`input-field font-mono ${inputErrorClass(errors.orderValue)}`}
                      value={form.orderValue}
                      onChange={(e) => updateField('orderValue', e.target.value)}
                    />
                    <FieldError message={errors.orderValue} />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="label-text">Payment Mode</label>
                    <div className="grid h-[42px] grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                      {(
                        [
                          { v: 'prepaid', l: 'Prepaid' },
                          { v: 'cod', l: 'COD' },
                        ] as const
                      ).map((pm) => (
                        <button
                          key={pm.v}
                          type="button"
                          onClick={() => updateField('paymentMode', pm.v)}
                          className={`rounded-lg text-[11px] font-bold transition ${
                            form.paymentMode === pm.v
                              ? 'bg-white text-brand-900 shadow-sm'
                              : 'text-slate-600 hover:text-brand-900'
                          }`}
                        >
                          {pm.l}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {form.paymentMode === 'cod' && (
                  <p className="rounded-lg bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800">
                    Cash on Delivery enabled —{' '}
                    <strong>{formatCurrency(Number(form.orderValue) || 0)}</strong> will be
                    collected from the customer.
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div>
                    <label className="label-text">
                      Weight (g) <RequiredMark />
                    </label>
                    <input
                      type="number"
                      min={50}
                      max={100000}
                      className={`input-field font-mono ${inputErrorClass(errors.weightGrams)}`}
                      value={form.weightGrams}
                      onChange={(e) => updateField('weightGrams', e.target.value)}
                      placeholder="500"
                    />
                    <FieldError message={errors.weightGrams} />
                  </div>
                  <div>
                    <label className="label-text">
                      Length (cm) <RequiredMark />
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      className={`input-field font-mono ${inputErrorClass(errors.lengthCm)}`}
                      value={form.lengthCm}
                      onChange={(e) => updateField('lengthCm', e.target.value)}
                      placeholder="20"
                    />
                    <FieldError message={errors.lengthCm} />
                  </div>
                  <div>
                    <label className="label-text">
                      Breadth (cm) <RequiredMark />
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      className={`input-field font-mono ${inputErrorClass(errors.breadthCm)}`}
                      value={form.breadthCm}
                      onChange={(e) => updateField('breadthCm', e.target.value)}
                      placeholder="15"
                    />
                    <FieldError message={errors.breadthCm} />
                  </div>
                  <div>
                    <label className="label-text">
                      Height (cm) <RequiredMark />
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      className={`input-field font-mono ${inputErrorClass(errors.heightCm)}`}
                      value={form.heightCm}
                      onChange={(e) => updateField('heightCm', e.target.value)}
                      placeholder="8"
                    />
                    <FieldError message={errors.heightCm} />
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <label className="label-text">
                      Boxes <RequiredMark />
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      className={`input-field font-mono ${inputErrorClass(errors.numberOfBoxes)}`}
                      value={form.numberOfBoxes}
                      onChange={(e) => updateField('numberOfBoxes', e.target.value)}
                      placeholder="1"
                    />
                    <FieldError message={errors.numberOfBoxes} />
                  </div>
                </div>

                {Number(form.numberOfBoxes) > 1 && (
                  <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                    <Boxes className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      <strong>{Number(form.numberOfBoxes)} boxes:</strong> Uses only{' '}
                      <strong>1 master barcode</strong> and generates{' '}
                      <strong>{Number(form.numberOfBoxes)} separate printable slips</strong> ending
                      in{' '}
                      <span className="font-mono font-bold">
                        {Array.from(
                          { length: Math.min(4, Number(form.numberOfBoxes)) },
                          (_, i) => `-${String(i + 1).padStart(3, '0')}`,
                        ).join(', ')}
                        {Number(form.numberOfBoxes) > 4 ? '…' : ''}
                      </span>
                      .
                    </span>
                  </p>
                )}

                {/* Live Weight Breakdown */}
                <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-600">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[10px] text-slate-500">
                      ({form.lengthCm || 0} × {form.breadthCm || 0} × {form.heightCm || 0}) ={' '}
                      {weightCalc.volumeCm3.toLocaleString('en-IN')} cm³ ÷ 5000 ={' '}
                      {(weightCalc.volGrams / 1000).toFixed(2)} kg
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-bold ${
                        weightCalc.isVolHigher
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-brand-100 text-brand-800'
                      }`}
                    >
                      Billed: {formatWeight(weightCalc.billedGrams)} (0.5 kg slab)
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>
                      Actual:{' '}
                      <strong className="text-slate-900">
                        {formatWeight(weightCalc.actualGrams)}
                      </strong>
                    </span>
                    <span>
                      Volumetric:{' '}
                      <strong
                        className={weightCalc.isVolHigher ? 'text-amber-700' : 'text-slate-900'}
                      >
                        {formatWeight(weightCalc.volGrams)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* SKU, HSN & E-Way Bill */}
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="label-text">SKU (optional)</label>
                    <input
                      maxLength={60}
                      className="input-field font-mono text-xs"
                      value={form.itemSku}
                      onChange={(e) => updateField('itemSku', e.target.value)}
                      placeholder="e.g. BSL31798"
                    />
                  </div>
                  <div>
                    <label className="label-text">HSN Code (optional)</label>
                    <input
                      maxLength={16}
                      className="input-field font-mono text-xs"
                      value={form.itemHsn}
                      onChange={(e) => updateField('itemHsn', e.target.value)}
                      placeholder="e.g. 6205"
                    />
                  </div>
                  <div>
                    <label className="label-text">E-Way Bill (12 digits)</label>
                    <input
                      inputMode="numeric"
                      maxLength={12}
                      className={`input-field font-mono text-xs ${inputErrorClass(errors.eWayBillNumber)}`}
                      value={form.eWayBillNumber}
                      onChange={(e) =>
                        updateField('eWayBillNumber', e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="Required if ≥ ₹50,000"
                    />
                    <FieldError message={errors.eWayBillNumber} />
                  </div>
                </div>

                {Number(form.orderValue) >= 50000 && !form.eWayBillNumber.trim() && (
                  <p className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      Order value is <strong>≥ ₹50,000</strong>. For interstate GST movement, enter
                      the 12-digit E-Way Bill number so it prints on your label and tax invoice.
                    </span>
                  </p>
                )}

                {/* Order Tags */}
                <div className="border-t border-slate-100 pt-3">
                  <OrderTagsInput
                    tags={tags}
                    onChange={setTags}
                    draft={tagDraft}
                    onDraftChange={setTagDraft}
                  />
                </div>

                <div>
                  <label className="label-text">Delivery Note (optional)</label>
                  <input
                    maxLength={500}
                    className="input-field text-xs"
                    value={form.notes}
                    onChange={(e) => updateField('notes', e.target.value)}
                    placeholder="e.g. Call customer before delivery"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={closeOrderModal} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={saveMutation.isPending} className="btn-primary">
                  {saveMutation.isPending
                    ? editingOrder
                      ? 'Saving Changes…'
                      : 'Creating Order…'
                    : editingOrder
                      ? 'Save Changes'
                      : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Ship Now Modal — Pick Warehouse Address + Choose Courier Partner -> Book */}
      {shipOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-3 backdrop-blur-xs sm:p-4">
          <div className="light-scroll max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4 sm:px-6">
              <div>
                <h3 className="text-lg font-extrabold text-brand-950">
                  Ship Order {shipOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  To {shipOrder.customer.city} ({shipOrder.customer.pincode}) •{' '}
                  {formatWeight(shipOrder.packageDetails.chargedWeightGrams)} billed •{' '}
                  {shipOrder.paymentMode.toUpperCase()}
                </p>
              </div>
              <button
                type="button"
                onClick={closeShipModal}
                aria-label="Close ship modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              {/* Step 1: Pick Warehouse Address */}
              <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-brand-900">
                    <MapPin className="h-3.5 w-3.5 text-brand-600" /> 1. Pick Warehouse Address{' '}
                    <RequiredMark />
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowAddWarehouse((v) => !v)}
                    className="text-xs font-bold text-brand-700 hover:text-brand-950"
                  >
                    {showAddWarehouse ? 'Hide Form' : '+ Add New Warehouse'}
                  </button>
                </div>

                {pickups.length === 0 ? (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                    <span>
                      <strong>No pickup warehouse found.</strong> Please add a pickup warehouse
                      address before booking shipments.
                    </span>
                  </div>
                ) : (
                  <CustomSelect
                    ariaLabel="Pickup warehouse address"
                    value={activePickup?._id ?? ''}
                    onChange={(val) => {
                      setSelectedPickupId(val);
                      setShipError('');
                    }}
                    placeholder="Select pickup warehouse…"
                    options={pickups.map((p) => ({
                      value: p._id,
                      label: `${p.label}${p.isDefault ? ' (Default)' : ''}`,
                      dotClass: p.isDefault ? 'bg-brand-600' : 'bg-slate-300',
                      description: `${p.addressLine1}, ${p.city} (${p.pincode})`,
                    }))}
                  />
                )}

                {showAddWarehouse && (
                  <form
                    noValidate
                    onSubmit={handleSaveWarehouse}
                    className="space-y-3 rounded-xl border border-brand-200 bg-white p-3.5"
                  >
                    <p className="text-xs font-bold text-brand-950">Add Pickup Warehouse</p>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                          Warehouse Label <RequiredMark />
                        </label>
                        <input
                          className={`input-field py-2 text-xs ${inputErrorClass(whErrors.label)}`}
                          value={whForm.label}
                          onChange={(e) => {
                            setWhForm((p) => ({ ...p, label: e.target.value }));
                            setWhErrors((p) => ({ ...p, label: undefined }));
                          }}
                          placeholder="Saki Naka Hub"
                        />
                        <FieldError message={whErrors.label} />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                          Contact Name <RequiredMark />
                        </label>
                        <input
                          className={`input-field py-2 text-xs ${inputErrorClass(whErrors.contactName)}`}
                          value={whForm.contactName}
                          onChange={(e) => {
                            setWhForm((p) => ({ ...p, contactName: e.target.value }));
                            setWhErrors((p) => ({ ...p, contactName: undefined }));
                          }}
                          placeholder="Dispatch Desk"
                        />
                        <FieldError message={whErrors.contactName} />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                          Phone <RequiredMark />
                        </label>
                        <input
                          inputMode="numeric"
                          maxLength={10}
                          className={`input-field py-2 font-mono text-xs ${inputErrorClass(whErrors.phone)}`}
                          value={whForm.phone}
                          onChange={(e) => {
                            setWhForm((p) => ({
                              ...p,
                              phone: e.target.value.replace(/\D/g, ''),
                            }));
                            setWhErrors((p) => ({ ...p, phone: undefined }));
                          }}
                          placeholder="9876543210"
                        />
                        <FieldError message={whErrors.phone} />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                        Street Address <RequiredMark />
                      </label>
                      <input
                        className={`input-field py-2 text-xs ${inputErrorClass(whErrors.addressLine1)}`}
                        value={whForm.addressLine1}
                        onChange={(e) => {
                          setWhForm((p) => ({ ...p, addressLine1: e.target.value }));
                          setWhErrors((p) => ({ ...p, addressLine1: undefined }));
                        }}
                        placeholder="Shop / Gala No., Industrial Estate, Street"
                      />
                      <FieldError message={whErrors.addressLine1} />
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                          City <RequiredMark />
                        </label>
                        <input
                          className={`input-field py-2 text-xs ${inputErrorClass(whErrors.city)}`}
                          value={whForm.city}
                          onChange={(e) => {
                            setWhForm((p) => ({ ...p, city: e.target.value }));
                            setWhErrors((p) => ({ ...p, city: undefined }));
                          }}
                        />
                        <FieldError message={whErrors.city} />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                          State <RequiredMark />
                        </label>
                        <input
                          className={`input-field py-2 text-xs ${inputErrorClass(whErrors.state)}`}
                          value={whForm.state}
                          onChange={(e) => {
                            setWhForm((p) => ({ ...p, state: e.target.value }));
                            setWhErrors((p) => ({ ...p, state: undefined }));
                          }}
                        />
                        <FieldError message={whErrors.state} />
                      </div>
                      <div>
                        <label className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                          Pincode <RequiredMark />
                        </label>
                        <input
                          inputMode="numeric"
                          maxLength={6}
                          className={`input-field py-2 font-mono text-xs ${inputErrorClass(whErrors.pincode)}`}
                          value={whForm.pincode}
                          onChange={(e) => {
                            setWhForm((p) => ({
                              ...p,
                              pincode: e.target.value.replace(/\D/g, ''),
                            }));
                            setWhErrors((p) => ({ ...p, pincode: undefined }));
                          }}
                        />
                        <FieldError message={whErrors.pincode} />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="submit"
                        disabled={addWarehouseMutation.isPending}
                        className="btn-primary py-1.5 text-xs"
                      >
                        {addWarehouseMutation.isPending ? 'Saving…' : 'Save Pickup Warehouse'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* Step 2: Category & Shipment Type */}
              <div className="grid gap-3 rounded-2xl border border-brand-100 bg-brand-50/50 p-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Courier Category</label>
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/80 p-1 ring-1 ring-slate-200/80">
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
                        onClick={() => {
                          setShipCategory(c.v);
                          setShipError('');
                        }}
                        className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                          shipCategory === c.v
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
                  <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/80 p-1 ring-1 ring-slate-200/80">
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
                        onClick={() => {
                          setShipType(t.v);
                          setShipError('');
                        }}
                        className={`rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                          shipType === t.v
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

              {/* Step 3: Choose Courier Partner */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-brand-900">
                    2. Choose Courier Partner ({CATEGORY_LABELS[shipCategory]})
                  </p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      getAvailableCount(shipCategory, shipType) > 0
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {getAvailableCount(shipCategory, shipType)} barcodes in pool
                  </span>
                </div>

                {!activePickup ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-center text-xs text-slate-500">
                    Add a pickup warehouse above first to view live courier partner rates.
                  </div>
                ) : loadingRates ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-sm text-brand-700">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading live courier rates…
                  </div>
                ) : matchingShipPartners.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-brand-200 p-5 text-center text-xs text-slate-500">
                    No active courier partner configured for{' '}
                    <strong>{CATEGORY_LABELS[shipCategory]}</strong> •{' '}
                    <strong>{SHIPMENT_TYPE_LABELS[shipType]}</strong>. Try another category.
                  </div>
                ) : (
                  <div className="light-scroll max-h-[240px] space-y-2 overflow-y-auto pr-1">
                    {matchingShipPartners.map((q) => {
                      const stock = getAvailableCount(shipCategory, shipType, q.courierCode);
                      const outOfStock = q.useBarcodeInventory !== false && stock === 0;
                      const selected = selectedCourierCode === q.courierCode;
                      return (
                        <button
                          key={q.courierCode}
                          type="button"
                          onClick={() => {
                            setSelectedCourierCode(q.courierCode);
                            setShipError('');
                          }}
                          className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition ${
                            selected
                              ? 'border-brand-600 bg-brand-50/40 shadow-sm ring-2 ring-brand-500/20'
                              : 'border-slate-200 bg-white hover:border-brand-300'
                          }`}
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <div
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                selected
                                  ? 'border-brand-600 bg-brand-600 text-white'
                                  : 'border-slate-300 bg-white'
                              }`}
                            >
                              {selected && <CheckCircle2 className="h-3.5 w-3.5" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-sm font-bold text-brand-950">
                                  {q.serviceName}
                                </span>
                                <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-bold uppercase text-brand-700">
                                  {q.mode}
                                </span>
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                                <span>Est. {q.estimatedDays} day(s)</span>
                                <span className="inline-flex items-center gap-0.5 font-semibold text-amber-600">
                                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                  {q.rating}
                                </span>
                                {q.useBarcodeInventory !== false && (
                                  <span
                                    className={
                                      outOfStock
                                        ? 'font-semibold text-rose-600'
                                        : 'font-semibold text-emerald-700'
                                    }
                                  >
                                    {outOfStock
                                      ? '0 barcodes (Out of stock)'
                                      : `${stock} barcode${stock === 1 ? '' : 's'} left`}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-base font-extrabold text-brand-950">
                              {formatCurrency(q.totalCharge)}
                            </p>
                            <p className="text-[10px] text-slate-400">incl. GST</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Validation / Booking Error Banner */}
              {shipError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{shipError}</span>
                </div>
              )}

              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button type="button" onClick={closeShipModal} className="btn-secondary">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={
                    bookMutation.isPending ||
                    !activePickup ||
                    !selectedCourierCode ||
                    isSelectedOutOfStock
                  }
                  onClick={handleConfirmBook}
                  className="btn-primary"
                >
                  {bookMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Booking AWB…
                    </>
                  ) : isSelectedOutOfStock ? (
                    'No Barcodes Available'
                  ) : selectedPartnerObj ? (
                    `Book (${formatCurrency(selectedPartnerObj.totalCharge)})`
                  ) : (
                    'Book Shipment'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order & Bill View Modal */}
      {viewOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-3 backdrop-blur-xs sm:p-4">
          <div className="light-scroll max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white px-5 py-4">
              <div>
                <h3 className="font-mono text-lg font-extrabold text-brand-950">
                  {viewOrder.orderNumber}
                </h3>
                <p className="text-xs text-slate-500">
                  {formatDate(viewOrder.createdAt)} •{' '}
                  {CATEGORY_LABELS[viewOrder.courierCategory ?? 'by_road']} •{' '}
                  {SHIPMENT_TYPE_LABELS[
                    viewOrder.shipmentType ??
                      inferShipmentType(viewOrder.packageDetails.chargedWeightGrams)
                  ]}{' '}
                  • {Math.max(1, viewOrder.numberOfBoxes ?? 1)}{' '}
                  {(viewOrder.numberOfBoxes ?? 1) === 1 ? 'Box' : 'Boxes'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewOrder(null)}
                aria-label="Close order details"
                className="rounded-lg p-1.5 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4 p-5 text-sm">
              {/* Bill Summary */}
              {(() => {
                const ship = getPopulatedShipment(viewOrder);
                return (
                  <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-brand-800">
                        Bill &amp; Payment Summary
                      </p>
                      <StatusBadge status={viewOrder.status} />
                    </div>
                    <div className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                      <div className="flex justify-between">
                        <span>Order / Declared Value</span>
                        <span className="font-semibold">
                          {formatCurrency(viewOrder.orderValue)} ({viewOrder.paymentMode.toUpperCase()})
                        </span>
                      </div>
                      {ship ? (
                        <>
                          <div className="flex justify-between">
                            <span>Freight Charge ({ship.serviceName})</span>
                            <span className="font-semibold">
                              {formatCurrency(ship.shippingCharge ?? 0)}
                            </span>
                          </div>
                          {(ship.codCharge ?? 0) > 0 && (
                            <div className="flex justify-between">
                              <span>COD Handling Fee</span>
                              <span className="font-semibold">
                                {formatCurrency(ship.codCharge ?? 0)}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between">
                            <span>GST (18%)</span>
                            <span className="font-semibold">
                              {formatCurrency(ship.gstAmount ?? 0)}
                            </span>
                          </div>
                          <div className="flex justify-between border-t border-brand-200 pt-2 text-base font-extrabold text-brand-950">
                            <span>Total Shipping Bill</span>
                            <span>{formatCurrency(ship.totalCharge ?? 0)}</span>
                          </div>
                        </>
                      ) : (
                        <p className="mt-1 rounded-lg bg-white px-3 py-2 text-[11px] text-slate-500">
                          Not shipped yet — click <strong>Ship Now</strong> to choose a courier
                          partner and see the exact bill amount.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Box Piece Barcodes (if booked) */}
              {getPopulatedShipment(viewOrder) && (
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Master AWB &amp; Box Slips
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold text-brand-900">
                    Master: {getPopulatedShipment(viewOrder)!.awb}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(getPopulatedShipment(viewOrder)!.pieceAwbs &&
                    getPopulatedShipment(viewOrder)!.pieceAwbs!.length > 0
                      ? getPopulatedShipment(viewOrder)!.pieceAwbs!
                      : [getPopulatedShipment(viewOrder)!.awb]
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
              )}

              {/* Recipient & Package */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Deliver To
                  </p>
                  <p className="mt-1 font-bold text-slate-900">{viewOrder.customer.name}</p>
                  <p className="text-xs text-slate-600">{viewOrder.customer.addressLine1}</p>
                  <p className="text-xs font-semibold text-slate-700">
                    {viewOrder.customer.city}, {viewOrder.customer.state} —{' '}
                    {viewOrder.customer.pincode}
                  </p>
                  <p className="text-xs text-slate-500">Ph: {viewOrder.customer.phone}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 p-4 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Package
                  </p>
                  <p className="mt-1 font-bold text-slate-900">
                    {viewOrder.items[0]?.name || 'Parcel'}
                  </p>
                  <p className="mt-1 text-slate-600">
                    Actual: {formatWeight(viewOrder.packageDetails.weightGrams)}
                  </p>
                  <p className="text-slate-600">
                    Size: {viewOrder.packageDetails.lengthCm}×{viewOrder.packageDetails.breadthCm}×
                    {viewOrder.packageDetails.heightCm} cm
                  </p>
                  <p className="font-bold text-brand-900">
                    Billed: {formatWeight(viewOrder.packageDetails.chargedWeightGrams)}
                  </p>
                </div>
              </div>

              {/* Tag Number Barcodes */}
              {viewOrder.tags && viewOrder.tags.length > 0 && (
                <div className="rounded-2xl border border-slate-200 p-4">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Tag Number Barcode{viewOrder.tags.length > 1 ? 's' : ''}
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {viewOrder.tags.map((tag) => (
                      <div
                        key={tag}
                        className="rounded-xl border border-slate-200 bg-white p-2.5 text-center"
                      >
                        <p className="mb-1 font-mono text-sm font-black tracking-widest text-brand-950">
                          {tag}
                        </p>
                        <BarcodeSvg value={tag} height={36} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {viewOrder.notes && (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
                  <strong>Note:</strong> {viewOrder.notes}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setViewOrder(null)}
                  className="btn-secondary"
                >
                  Close
                </button>
                {canUserEditOrder(viewOrder) && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewOrder;
                      setViewOrder(null);
                      openEditModal(target);
                    }}
                    className="btn-secondary"
                  >
                    <Pencil className="h-4 w-4" /> Edit Order
                  </button>
                )}
                {viewOrder.status === 'ready_to_ship' && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewOrder;
                      setViewOrder(null);
                      openShipNowModal(target);
                    }}
                    className="btn-primary"
                  >
                    <Truck className="h-4 w-4" /> Ship Now
                  </button>
                )}
                {getPopulatedShipment(viewOrder) && (
                  <>
                    <Link
                      href={`/dashboard/shipments/${getPopulatedShipment(viewOrder)!.awb}/invoice`}
                      className="btn-secondary"
                    >
                      <FileText className="h-4 w-4" /> Tax Invoice
                    </Link>
                    <Link
                      href={`/dashboard/shipments/${getPopulatedShipment(viewOrder)!.awb}/label`}
                      className="btn-primary"
                    >
                      <Printer className="h-4 w-4" /> Print{' '}
                      {(viewOrder.numberOfBoxes ?? 1) > 1
                        ? `${viewOrder.numberOfBoxes} Slips`
                        : 'Label'}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel order ${cancelTarget?.orderNumber ?? ''}?`}
        description="This order will be marked as cancelled and cannot be edited or shipped until recreated."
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
