'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Building2, Database, Server, ShieldAlert, Users, Zap } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { formatCurrency, formatDateTime } from '@/lib/utils';

interface AdminOrg {
  _id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  walletBalance: number;
  createdAt: string;
}

interface AdminOverview {
  metrics: {
    totalOrganizations: number;
    totalUsers: number;
    totalOrders: number;
    totalShipments: number;
    platformShippingRevenue: number;
  };
  systemHealth: {
    database: string;
    cacheMode: string;
    queueMode: string;
    uptimeSeconds: number;
  };
  organizations: AdminOrg[];
  auditLogs: Array<{
    _id: string;
    action: string;
    actorEmail: string;
    outcome: string;
    createdAt: string;
  }>;
}

export default function SuperAdminPage() {
  const qc = useQueryClient();
  const [toggleTarget, setToggleTarget] = useState<AdminOrg | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get<AdminOverview>('/admin/overview')).data,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'active' | 'suspended' }) =>
      api.patch(`/admin/organizations/${id}/status`, { status }),
    onSuccess: (_res, vars) => {
      toast.success(`Organization marked as ${vars.status}`);
      setToggleTarget(null);
      qc.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Status update failed'),
  });

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading platform telemetry…</div>;
  if (error || !data) {
    return (
      <div className="surface-card p-8 text-center text-sm text-rose-600">
        Super Admin privileges are required to view this panel.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-950">
          <ShieldAlert className="h-5 w-5 text-brand-600" /> Super Admin Control Tower
        </h2>
        <p className="text-xs text-slate-500">
          Platform-wide tenants, revenue, infrastructure health, and audit stream.
        </p>
      </div>

      {/* Infrastructure Health Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="surface-card flex items-center gap-3 p-4">
          <Database className="h-5 w-5 text-emerald-600" />
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-500">MongoDB Atlas</p>
            <p className="text-sm font-bold text-brand-950">{data.systemHealth.database.toUpperCase()}</p>
          </div>
        </div>
        <div className="surface-card flex items-center gap-3 p-4">
          <Zap className="h-5 w-5 text-brand-600" />
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-500">Cache &amp; Limiter</p>
            <p className="text-sm font-bold text-brand-950">{data.systemHealth.cacheMode}</p>
          </div>
        </div>
        <div className="surface-card flex items-center gap-3 p-4">
          <Server className="h-5 w-5 text-sky-600" />
          <div>
            <p className="text-[11px] font-semibold uppercase text-slate-500">Queue Engine</p>
            <p className="text-sm font-bold text-brand-950">{data.systemHealth.queueMode}</p>
          </div>
        </div>
      </div>

      {/* Platform KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-card p-5">
          <Building2 className="h-4 w-4 text-brand-600" />
          <p className="mt-2 text-2xl font-extrabold text-brand-950">{data.metrics.totalOrganizations}</p>
          <p className="text-xs text-slate-500">Organizations</p>
        </div>
        <div className="surface-card p-5">
          <Users className="h-4 w-4 text-brand-600" />
          <p className="mt-2 text-2xl font-extrabold text-brand-950">{data.metrics.totalUsers}</p>
          <p className="text-xs text-slate-500">Total Users</p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold text-slate-500">Total Shipments</p>
          <p className="mt-2 text-2xl font-extrabold text-brand-950">{data.metrics.totalShipments}</p>
        </div>
        <div className="surface-card p-5">
          <p className="text-xs font-semibold text-slate-500">Shipping GMV</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-600">
            {formatCurrency(data.metrics.platformShippingRevenue)}
          </p>
        </div>
      </div>

      {/* Organizations */}
      <div className="surface-card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-brand-950">Tenant Organizations</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-brand-50/70 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Organization</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Wallet Balance</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.organizations.map((org) => (
                <tr key={org._id}>
                  <td className="px-5 py-3.5">
                    <p className="font-bold text-brand-950">{org.name}</p>
                    <p className="font-mono text-xs text-slate-500">{org.slug}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-semibold uppercase text-brand-700">{org.plan}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={org.status} /></td>
                  <td className="px-5 py-3.5 text-right font-bold text-brand-950">{formatCurrency(org.walletBalance)}</td>
                  <td className="px-5 py-3.5 text-right">
                    {org.slug !== 'speed-express-hq' ? (
                      <button
                        type="button"
                        onClick={() => setToggleTarget(org)}
                        className={`btn-secondary py-1.5 text-xs ${
                          org.status === 'active'
                            ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {org.status === 'active' ? 'Suspend' : 'Activate'}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">HQ</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Platform Audit Logs */}
      <div className="surface-card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-brand-950">Recent Platform Audits</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="bg-brand-50/70 font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.auditLogs.map((a) => (
                <tr key={a._id}>
                  <td className="px-5 py-3 font-mono font-semibold text-brand-900">{a.action}</td>
                  <td className="px-5 py-3 text-slate-600">{a.actorEmail || 'system'}</td>
                  <td className="px-5 py-3 text-slate-500">{formatDateTime(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.status === 'active'
            ? `Suspend ${toggleTarget.name}?`
            : `Reactivate ${toggleTarget?.name ?? ''}?`
        }
        description={
          toggleTarget?.status === 'active'
            ? 'Members of this organization will be temporarily blocked from accessing their dashboard until reactivated.'
            : 'Members will regain full access to their workspace and shipments immediately.'
        }
        confirmLabel={toggleTarget?.status === 'active' ? 'Suspend Org' : 'Activate Org'}
        variant={toggleTarget?.status === 'active' ? 'danger' : 'primary'}
        loading={statusMutation.isPending}
        onConfirm={() => {
          if (toggleTarget) {
            statusMutation.mutate({
              id: toggleTarget._id,
              status: toggleTarget.status === 'active' ? 'suspended' : 'active',
            });
          }
        }}
        onClose={() => setToggleTarget(null)}
      />
    </div>
  );
}
