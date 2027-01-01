'use client';

import React, { useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertTriangle,
  Ban,
  Barcode,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plane,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { api, API_BASE_URL } from '@/lib/api';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CustomSelect } from '@/components/CustomSelect';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDateTime } from '@/lib/utils';

type CourierCategory = 'by_road' | 'by_air' | 'premium';
type ShipmentType = 'document' | '1_5_kg' | '1_kg';

const CATEGORY_META: Record<CourierCategory, { label: string; icon: React.ComponentType<{ className?: string }>; badge: string }> = {
  by_road: { label: 'By Road', icon: Truck, badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  by_air: { label: 'By Air', icon: Plane, badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  premium: { label: 'Premium', icon: Sparkles, badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
};

const TYPE_LABELS: Record<ShipmentType, string> = {
  document: 'Document',
  '1_5_kg': '1/5 KG',
  '1_kg': '1 KG',
};

interface SummaryBucket {
  courierCategory: CourierCategory;
  categoryLabel: string;
  shipmentType: ShipmentType;
  shipmentTypeLabel: string;
  total: number;
  available: number;
  assigned: number;
  void: number;
  remaining: number;
  lowStock: boolean;
}

interface BarcodeRow {
  _id: string;
  barcode: string;
  courierCategory: CourierCategory;
  shipmentType: ShipmentType;
  courierCode: string;
  status: 'available' | 'assigned' | 'void';
  assignedOrderNumber?: string;
  assignedOrganizationId?: { name: string } | null;
  assignedAt?: string;
  issueDate?: string | null;
  expiryDate?: string | null;
  batchId?: string;
  notes?: string;
  createdAt: string;
}

interface ImportReport {
  batchId: string;
  totalRows: number;
  importedCount: number;
  duplicateInFileCount: number;
  duplicateInDbCount: number;
  invalidCount: number;
  errors: Array<{ rowNumber: number; value: string; reason: string }>;
}

interface RateCardOption {
  courierCode: string;
  serviceName: string;
  courierCategory: CourierCategory;
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (typeof window !== 'undefined') {
    const token = window.sessionStorage.getItem('sx_token');
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export default function AdminBarcodesPage() {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [catFilter, setCatFilter] = useState<string>('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [search, setSearch] = useState('');

  const [showImport, setShowImport] = useState(false);
  const [importCategory, setImportCategory] = useState<CourierCategory>('by_road');
  const [importType, setImportType] = useState<ShipmentType>('document');
  const [importCourier, setImportCourier] = useState('');
  const [importNotes, setImportNotes] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [importReports, setImportReports] = useState<Array<{ fileName: string; report?: ImportReport; error?: string }>>([]);

  const [deleteTarget, setDeleteTarget] = useState<BarcodeRow | null>(null);
  const [statusTarget, setStatusTarget] = useState<{ row: BarcodeRow; next: 'available' | 'void' } | null>(null);

  const { data: summary } = useQuery({
    queryKey: ['admin-barcodes-summary'],
    queryFn: async () =>
      (await api.get<{ buckets: SummaryBucket[]; totals: { total: number; available: number; assigned: number; void: number; remaining: number } }>('/admin/barcodes/summary')).data,
  });

  const { data: rateCards } = useQuery({
    queryKey: ['admin-rates'],
    queryFn: async () => (await api.get<{ items: RateCardOption[] }>('/admin/rates')).data.items,
  });

  const { data: listRes, isLoading } = useQuery({
    queryKey: ['admin-barcodes', catFilter, typeFilter, statusFilter, search],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (catFilter) qs.set('courierCategory', catFilter);
      if (typeFilter) qs.set('shipmentType', typeFilter);
      if (statusFilter) qs.set('status', statusFilter);
      if (search) qs.set('search', search);
      return api.get<BarcodeRow[]>(`/admin/barcodes?${qs.toString()}`);
    },
  });

  const rows = listRes?.data ?? [];

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ['admin-barcodes'] });
    qc.invalidateQueries({ queryKey: ['admin-barcodes-summary'] });
    qc.invalidateQueries({ queryKey: ['admin-rates'] });
    qc.invalidateQueries({ queryKey: ['barcode-availability'] });
  };

  const handleDownload = async (endpoint: string, fallbackName: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        credentials: 'include',
        headers: getAuthHeaders(),
      });
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fallbackName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download Excel file');
    }
  };

  const handleExport = () => {
    const qs = new URLSearchParams();
    if (catFilter) qs.set('courierCategory', catFilter);
    if (typeFilter) qs.set('shipmentType', typeFilter);
    if (statusFilter) qs.set('status', statusFilter);
    const suffix = [catFilter, typeFilter].filter(Boolean).join('-') || 'all';
    handleDownload(`/admin/barcodes/export?${qs.toString()}`, `speed-express-barcodes-${suffix}.xlsx`);
  };

  const addFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    const valid: File[] = [];
    const rejected: string[] = [];
    for (const f of incoming) {
      if (/\.(xlsx|xls|csv)$/i.test(f.name)) {
        valid.push(f);
      } else {
        rejected.push(f.name);
      }
    }
    if (rejected.length > 0) {
      toast.error(`Skipped unsupported file(s): ${rejected.join(', ')}. Use .xlsx, .xls, or .csv.`);
    }
    if (valid.length > 0) {
      setSelectedFiles((prev) => {
        const existingKeys = new Set(prev.map((f) => `${f.name}:${f.size}`));
        const fresh = valid.filter((f) => !existingKeys.has(`${f.name}:${f.size}`));
        return [...prev, ...fresh];
      });
    }
  };

  const removeQueuedFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      toast.error('Please drag & drop or select at least one Excel (.xlsx, .xls) or CSV (.csv) file');
      return;
    }

    setUploading(true);
    setImportReports([]);
    const results: Array<{ fileName: string; report?: ImportReport; error?: string }> = [];
    let totalImported = 0;

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        setUploadProgress(`Importing ${i + 1} of ${selectedFiles.length}: ${file.name}…`);

        try {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('courierCategory', importCategory);
          formData.append('shipmentType', importType);
          formData.append('courierCode', importCourier);
          formData.append('notes', importNotes);

          const res = await fetch(`${API_BASE_URL}/admin/barcodes/import`, {
            method: 'POST',
            credentials: 'include',
            headers: getAuthHeaders(),
            body: formData,
          });
          const json = await res.json();
          if (!res.ok || !json.success) {
            throw new Error(json.error?.message || 'Import failed');
          }
          totalImported += Number(json.data.importedCount || 0);
          results.push({ fileName: file.name, report: json.data as ImportReport });
        } catch (err) {
          results.push({
            fileName: file.name,
            error: err instanceof Error ? err.message : 'Upload failed',
          });
        }
      }

      setImportReports(results);
      refreshAll();
      toast.success(
        `Imported ${totalImported} barcode(s) from ${selectedFiles.length} file(s) into ${CATEGORY_META[importCategory].label} → ${TYPE_LABELS[importType]}`,
      );
      setSelectedFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'available' | 'void' }) =>
      api.patch(`/admin/barcodes/${id}/status`, { status }),
    onSuccess: (_r, vars) => {
      toast.success(vars.status === 'void' ? 'Barcode marked as void' : 'Barcode restored to available');
      setStatusTarget(null);
      refreshAll();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to update status'),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.del(`/admin/barcodes/${id}`),
    onSuccess: () => {
      toast.success('Barcode deleted');
      setDeleteTarget(null);
      refreshAll();
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete barcode'),
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-950">
            <Barcode className="h-5 w-5 text-brand-600" /> Courier Barcode Inventory
          </h2>
          <p className="text-xs text-slate-500">
            Separate barcode pools for <strong>By Road</strong>, <strong>By Air</strong>, and{' '}
            <strong>Premium</strong> across <strong>Document</strong>, <strong>1/5 KG</strong>, and{' '}
            <strong>1 KG</strong> with atomic assignment.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleDownload('/admin/barcodes/template', 'speed-express-barcode-template.xlsx')}
            className="btn-secondary text-xs"
          >
            <FileSpreadsheet className="h-4 w-4" /> Template
          </button>
          <button type="button" onClick={handleExport} className="btn-secondary text-xs">
            <Download className="h-4 w-4" /> Export Excel
          </button>
          <button
            type="button"
            onClick={() => {
              setImportReports([]);
              setSelectedFiles([]);
              setShowImport(true);
            }}
            className="btn-primary text-xs"
          >
            <Upload className="h-4 w-4" /> Import Excel
          </button>
        </div>
      </div>

      {/* Overall Totals */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Total Barcodes</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-950">{summary?.totals.total ?? 0}</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Available / Remaining</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600">{summary?.totals.available ?? 0}</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Used (Assigned)</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-700">{summary?.totals.assigned ?? 0}</p>
        </div>
        <div className="surface-card p-4">
          <p className="text-xs font-semibold text-slate-500">Voided</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-500">{summary?.totals.void ?? 0}</p>
        </div>
      </div>

      {/* 3 Category × 3 Shipment Type Isolated Inventory Matrix */}
      <div className="grid gap-4 lg:grid-cols-3">
        {(['by_road', 'by_air', 'premium'] as CourierCategory[]).map((cat) => {
          const meta = CATEGORY_META[cat];
          const Icon = meta.icon;
          const catBuckets = summary?.buckets.filter((b) => b.courierCategory === cat) ?? [];

          return (
            <div key={cat} className="surface-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 bg-brand-50/60 px-5 py-3.5">
                <span className="flex items-center gap-2 text-sm font-extrabold text-brand-950">
                  <Icon className="h-4 w-4 text-brand-600" /> {meta.label}
                </span>
                <span className="text-xs font-semibold text-brand-700">
                  {catBuckets.reduce((sum, b) => sum + b.available, 0)} left
                </span>
              </div>
              <div className="divide-y divide-slate-100">
                {catBuckets.map((b) => {
                  const isSelected = catFilter === b.courierCategory && typeFilter === b.shipmentType;
                  return (
                    <button
                      key={`${b.courierCategory}-${b.shipmentType}`}
                      type="button"
                      onClick={() => {
                        if (isSelected) {
                          setCatFilter('');
                          setTypeFilter('');
                        } else {
                          setCatFilter(b.courierCategory);
                          setTypeFilter(b.shipmentType);
                        }
                      }}
                      className={`flex w-full items-center justify-between px-5 py-3 text-left transition ${
                        isSelected ? 'bg-brand-50 ring-1 ring-inset ring-brand-300' : 'hover:bg-brand-50/40'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-brand-950">{b.shipmentTypeLabel}</p>
                        <p className="text-[11px] text-slate-500">
                          Used: {b.assigned} • Total: {b.total}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            b.available === 0
                              ? 'bg-rose-50 text-rose-700'
                              : b.lowStock
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {b.lowStock && <AlertTriangle className="h-3 w-3" />}
                          {b.available} avail
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Filters */}
      <div className="surface-card grid gap-3 p-4 sm:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search barcode, order #, batch…"
            className="input-field pl-10"
          />
        </div>
        <CustomSelect
          ariaLabel="Filter by courier category"
          value={catFilter}
          onChange={setCatFilter}
          options={[
            { value: '', label: 'All Categories', dotClass: 'bg-slate-400' },
            { value: 'by_road', label: 'By Road', dotClass: 'bg-blue-500' },
            { value: 'by_air', label: 'By Air', dotClass: 'bg-sky-500' },
            { value: 'premium', label: 'Premium', dotClass: 'bg-indigo-500' },
          ]}
        />
        <CustomSelect
          ariaLabel="Filter by shipment type"
          value={typeFilter}
          onChange={setTypeFilter}
          options={[
            { value: '', label: 'All Shipment Types' },
            { value: 'document', label: 'Document' },
            { value: '1_5_kg', label: '1/5 KG' },
            { value: '1_kg', label: '1 KG' },
          ]}
        />
        <CustomSelect
          ariaLabel="Filter by barcode status"
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: '', label: 'All Statuses', dotClass: 'bg-slate-400' },
            { value: 'available', label: 'Available', dotClass: 'bg-emerald-500' },
            { value: 'assigned', label: 'Used (Assigned)', dotClass: 'bg-brand-600' },
            { value: 'void', label: 'Void', dotClass: 'bg-rose-500' },
          ]}
        />
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Consignment #</th>
                <th className="px-5 py-3">Category / Type</th>
                <th className="px-5 py-3">Issue / Expiry</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Assigned Order</th>
                <th className="px-5 py-3">Batch</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading barcode inventory…
                  </td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r._id} className="hover:bg-brand-50/30">
                  <td className="px-5 py-3.5 font-mono text-xs font-bold text-brand-900">
                    {r.barcode}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${CATEGORY_META[r.courierCategory].badge}`}>
                      {CATEGORY_META[r.courierCategory].label}
                    </span>
                    <span className="ml-1.5 text-xs font-semibold text-slate-700">
                      {TYPE_LABELS[r.shipmentType]}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    <p>Issued: {r.issueDate ? r.issueDate.slice(0, 10) : '—'}</p>
                    <p className={r.expiryDate && new Date(r.expiryDate) < new Date() ? 'font-bold text-rose-600' : 'text-slate-500'}>
                      Exp: {r.expiryDate ? r.expiryDate.slice(0, 10) : 'No expiry'}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={r.status === 'available' ? 'active' : r.status === 'assigned' ? 'booked' : 'cancelled'} />
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {r.assignedOrderNumber ? (
                      <>
                        <p className="font-mono font-bold text-brand-800">{r.assignedOrderNumber}</p>
                        <p className="text-[11px] text-slate-500">{r.assignedOrganizationId?.name || ''}</p>
                      </>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">
                    <p className="font-mono text-[10px]">{r.batchId || '—'}</p>
                    <p>{formatDateTime(r.createdAt)}</p>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {r.status !== 'assigned' ? (
                      <div className="inline-flex items-center gap-1.5">
                        {r.status === 'available' ? (
                          <button
                            type="button"
                            onClick={() => setStatusTarget({ row: r, next: 'void' })}
                            title="Mark as void"
                            className="btn-secondary px-2 py-1 text-xs text-amber-700"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setStatusTarget({ row: r, next: 'available' })}
                            title="Restore barcode"
                            className="btn-secondary px-2 py-1 text-xs text-emerald-700"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          title="Delete barcode"
                          className="btn-secondary border-rose-200 px-2 py-1 text-xs text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <span className="text-[11px] font-semibold text-slate-400">Locked</span>
                    )}
                  </td>
                </tr>
              ))}
              {!isLoading && rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-slate-500">
                    No barcodes match this filter. Click <strong>Import Excel</strong> to add inventory.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Excel Import Modal */}
      {showImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-brand-950">Import Barcodes via Excel</h3>
                <p className="text-xs text-slate-500">
                  Accepts <strong>Consignment Numbers, Issue Date, Expiry Date</strong> (.xlsx, .xls, or .csv). Duplicates are blocked automatically.
                </p>
              </div>
              <button type="button" onClick={() => setShowImport(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleImportSubmit} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label-text">Courier Category *</label>
                  <CustomSelect<CourierCategory>
                    ariaLabel="Import courier category"
                    value={importCategory}
                    onChange={(val) => {
                      setImportCategory(val);
                      setImportCourier('');
                    }}
                    options={[
                      { value: 'by_road', label: 'By Road', dotClass: 'bg-blue-500', description: 'Surface cargo & parcels' },
                      { value: 'by_air', label: 'By Air', dotClass: 'bg-sky-500', description: 'Express air network' },
                      { value: 'premium', label: 'Premium', dotClass: 'bg-indigo-500', description: 'Priority guaranteed SLA' },
                    ]}
                  />
                </div>
                <div>
                  <label className="label-text">Shipment Type *</label>
                  <CustomSelect<ShipmentType>
                    ariaLabel="Import shipment type"
                    value={importType}
                    onChange={setImportType}
                    options={[
                      { value: 'document', label: 'Document', description: 'Envelopes & papers' },
                      { value: '1_5_kg', label: '1/5 KG', description: 'Standard 0.5–5 kg' },
                      { value: '1_kg', label: '1 KG', description: 'Up to 1 kg slab' },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="label-text">Assign to Specific Courier (Optional)</label>
                <CustomSelect
                  ariaLabel="Assign to specific courier"
                  value={importCourier}
                  onChange={setImportCourier}
                  options={[
                    {
                      value: '',
                      label: `Shared Pool (any ${CATEGORY_META[importCategory].label} courier)`,
                      dotClass: 'bg-emerald-500',
                    },
                    ...(rateCards
                      ?.filter((c) => c.courierCategory === importCategory)
                      .map((c) => ({
                        value: c.courierCode,
                        label: c.serviceName,
                        description: c.courierCode,
                        dotClass: 'bg-brand-500',
                      })) ?? []),
                  ]}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="label-text mb-0">Excel / CSV Files (Single or Multiple) *</label>
                  {selectedFiles.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFiles([]);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      Clear all ({selectedFiles.length})
                    </button>
                  )}
                </div>

                {/* Multi-File Drag & Drop Zone */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                  onDragEnter={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(true);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(true);
                  }}
                  onDragLeave={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(false);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setIsDragging(false);
                    if (e.dataTransfer.files?.length) {
                      addFiles(e.dataTransfer.files);
                    }
                  }}
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-all ${
                    isDragging
                      ? 'scale-[1.01] border-brand-500 bg-brand-100/70 shadow-glow'
                      : 'border-brand-300 bg-brand-50/40 hover:border-brand-500 hover:bg-brand-50'
                  }`}
                >
                  <div className={`mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl transition ${isDragging ? 'bg-brand-600 text-white' : 'bg-white text-brand-600 shadow-sm'}`}>
                    <Upload className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-bold text-brand-950">
                    {isDragging ? 'Drop Excel / CSV files here' : 'Drag & drop files here, or click to browse'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Select one or multiple <strong>.xlsx, .xls, or .csv</strong> files (max 5 MB each)
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".xlsx,.xls,.csv"
                    onChange={(e) => {
                      if (e.target.files?.length) addFiles(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </div>

                {/* Selected Files Queue */}
                {selectedFiles.length > 0 && (
                  <ul className="mt-3 max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/60 p-2">
                    {selectedFiles.map((file, idx) => (
                      <li
                        key={`${file.name}-${file.size}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs shadow-sm"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />
                          <span className="truncate font-semibold text-brand-950">{file.name}</span>
                          <span className="shrink-0 text-[10px] text-slate-400">
                            {formatFileSize(file.size)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeQueuedFile(idx);
                          }}
                          aria-label={`Remove ${file.name}`}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label className="label-text">Batch Notes (Optional)</label>
                <input
                  className="input-field"
                  value={importNotes}
                  onChange={(e) => setImportNotes(e.target.value)}
                  placeholder="e.g. Jan 2027 stock from courier partner"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => handleDownload('/admin/barcodes/template', 'speed-express-barcode-template.xlsx')}
                  className="text-xs font-semibold text-brand-600 underline hover:text-brand-800"
                >
                  Download Sample Template
                </button>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setShowImport(false)} className="btn-secondary">
                    Close
                  </button>
                  <button type="submit" disabled={uploading || selectedFiles.length === 0} className="btn-primary">
                    <Upload className="h-4 w-4" />
                    {uploading
                      ? uploadProgress || 'Importing…'
                      : selectedFiles.length > 1
                        ? `Import ${selectedFiles.length} Files`
                        : 'Upload & Import'}
                  </button>
                </div>
              </div>
            </form>

            {importReports.length > 0 && (
              <div className="mt-5 space-y-3">
                {/* Aggregate Totals */}
                <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-brand-950">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    Import Complete ({importReports.length} file{importReports.length > 1 ? 's' : ''})
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-lg bg-white p-2 text-center">
                      <p className="font-extrabold text-emerald-600">
                        {importReports.reduce((s, r) => s + (r.report?.importedCount ?? 0), 0)}
                      </p>
                      <p className="text-[10px] text-slate-500">Imported</p>
                    </div>
                    <div className="rounded-lg bg-white p-2 text-center">
                      <p className="font-extrabold text-amber-600">
                        {importReports.reduce((s, r) => s + (r.report?.duplicateInFileCount ?? 0), 0)}
                      </p>
                      <p className="text-[10px] text-slate-500">File Dupes</p>
                    </div>
                    <div className="rounded-lg bg-white p-2 text-center">
                      <p className="font-extrabold text-amber-600">
                        {importReports.reduce((s, r) => s + (r.report?.duplicateInDbCount ?? 0), 0)}
                      </p>
                      <p className="text-[10px] text-slate-500">Already in DB</p>
                    </div>
                    <div className="rounded-lg bg-white p-2 text-center">
                      <p className="font-extrabold text-rose-600">
                        {importReports.reduce((s, r) => s + (r.report?.invalidCount ?? 0), 0)}
                      </p>
                      <p className="text-[10px] text-slate-500">Invalid</p>
                    </div>
                  </div>
                </div>

                {/* Per-file Breakdown */}
                <div className="max-h-52 space-y-2 overflow-y-auto">
                  {importReports.map((item, idx) => (
                    <div key={`${item.fileName}-${idx}`} className="rounded-xl border border-slate-200 bg-white p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-bold text-brand-950">{item.fileName}</span>
                        {item.error ? (
                          <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                            Failed
                          </span>
                        ) : (
                          <span className="shrink-0 font-mono text-[10px] text-emerald-700">
                            +{item.report?.importedCount} ({item.report?.batchId})
                          </span>
                        )}
                      </div>
                      {item.error && <p className="mt-1 text-[11px] text-rose-600">{item.error}</p>}
                      {item.report && item.report.errors.length > 0 && (
                        <ul className="mt-2 max-h-24 space-y-0.5 overflow-y-auto rounded-lg bg-rose-50/60 p-2 text-[10px] text-rose-700">
                          {item.report.errors.map((err, ei) => (
                            <li key={ei}>
                              Row {err.rowNumber} (<span className="font-mono">{err.value}</span>): {err.reason}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.next === 'void' ? `Mark ${statusTarget.row.barcode} as void?` : `Restore ${statusTarget?.row.barcode ?? ''}?`}
        description={
          statusTarget?.next === 'void'
            ? 'Voided barcodes are skipped during automatic shipment assignment.'
            : 'This barcode will return to the available pool for its exact category and shipment type.'
        }
        confirmLabel={statusTarget?.next === 'void' ? 'Mark Void' : 'Restore'}
        variant={statusTarget?.next === 'void' ? 'warning' : 'primary'}
        loading={updateStatusMutation.isPending}
        onConfirm={() => {
          if (statusTarget) updateStatusMutation.mutate({ id: statusTarget.row._id, status: statusTarget.next });
        }}
        onClose={() => setStatusTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete barcode ${deleteTarget?.barcode ?? ''}?`}
        description="Only unassigned barcodes can be deleted. This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        loading={deleteMutation.isPending}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget._id);
        }}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
