'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Building2, Search, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { formatCurrency, formatDateTime, formatStatusLabel } from '@/lib/utils';

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  status: string;
  isSuperAdmin: boolean;
  ordersCount: number;
  shippingSpend: number;
  lastLoginAt?: string;
  organizations: Array<{ organizationId: string; name: string; role: string; walletBalance: number; plan: string }>;
}

interface AdminOrg {
  _id: string;
  name: string;
  slug: string;
  plan: string;
  status: string;
  walletBalance: number;
  ordersCount: number;
  shipmentsCount: number;
  shippingRevenue: number;
}

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'users' | 'orgs'>('users');
  const [search, setSearch] = useState('');
  const [userTarget, setUserTarget] = useState<AdminUser | null>(null);
  const [orgTarget, setOrgTarget] = useState<AdminOrg | null>(null);

  const { data: users } = useQuery({
    queryKey: ['admin-users', search],
    queryFn: async () =>
      (await api.get<{ items: AdminUser[] }>(`/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`)).data.items,
  });

  const { data: orgs } = useQuery({
    queryKey: ['admin-orgs'],
    queryFn: async () => (await api.get<{ items: AdminOrg[] }>('/admin/organizations')).data.items,
  });

  const toggleUser = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'active' | 'suspended' }) =>
      api.patch(`/admin/users/${id}/status`, { status }),
    onSuccess: (_r, v) => {
      toast.success(`User marked as ${v.status}`);
      setUserTarget(null);
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed'),
  });

  const toggleOrg = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: 'active' | 'suspended' }) =>
      api.patch(`/admin/organizations/${id}/status`, { status }),
    onSuccess: (_r, v) => {
      toast.success(`Organization marked as ${v.status}`);
      setOrgTarget(null);
      qc.invalidateQueries({ queryKey: ['admin-orgs'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed'),
  });

  const updatePlan = useMutation({
    mutationFn: async ({ id, plan }: { id: string; plan: string }) =>
      api.patch(`/admin/organizations/${id}/plan`, { plan }),
    onSuccess: () => {
      toast.success('Organization plan updated');
      qc.invalidateQueries({ queryKey: ['admin-orgs'] });
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-brand-950">Users &amp; Organizations</h2>
          <p className="text-xs text-slate-500">
            Manage platform accounts, upgrade business plans, and monitor per-user orders and spend.
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-white p-1 shadow-sm border border-slate-200">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold ${tab === 'users' ? 'bg-brand-600 text-white' : 'text-slate-600'}`}
          >
            <Users className="h-3.5 w-3.5" /> Users ({users?.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setTab('orgs')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold ${tab === 'orgs' ? 'bg-brand-600 text-white' : 'text-slate-600'}`}
          >
            <Building2 className="h-3.5 w-3.5" /> Organizations ({orgs?.length ?? 0})
          </button>
        </div>
      </div>

      {tab === 'users' ? (
        <>
          <div className="surface-card p-4">
            <div className="relative max-w-md">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search user name, email, or phone…" className="input-field pl-10" />
            </div>
          </div>
          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="bg-brand-50/70 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">User</th>
                    <th className="px-5 py-3">Workspace / Role</th>
                    <th className="px-5 py-3">Orders</th>
                    <th className="px-5 py-3">Spend</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Last Login</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users?.map((u) => (
                    <tr key={u._id} className="hover:bg-brand-50/30">
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-brand-950">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs">
                        {u.organizations[0] ? (
                          <>
                            <p className="font-semibold text-slate-900">{u.organizations[0].name}</p>
                            <p className="text-slate-500">{formatStatusLabel(u.organizations[0].role)}</p>
                          </>
                        ) : '—'}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-brand-900">{u.ordersCount}</td>
                      <td className="px-5 py-3.5 font-semibold text-brand-950">{formatCurrency(u.shippingSpend)}</td>
                      <td className="px-5 py-3.5"><StatusBadge status={u.status} /></td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">{formatDateTime(u.lastLoginAt)}</td>
                      <td className="px-5 py-3.5 text-right">
                        {!u.isSuperAdmin ? (
                          <button
                            type="button"
                            onClick={() => setUserTarget(u)}
                            className={`btn-secondary py-1.5 text-xs ${u.status === 'active' ? 'border-rose-200 text-rose-700 hover:bg-rose-50' : 'border-emerald-200 text-emerald-700'}`}
                          >
                            {u.status === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-brand-600">Super Admin</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-brand-50/70 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Organization</th>
                  <th className="px-5 py-3">Plan</th>
                  <th className="px-5 py-3">Orders / AWBs</th>
                  <th className="px-5 py-3 text-right">Wallet</th>
                  <th className="px-5 py-3 text-right">Revenue</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgs?.map((org) => (
                  <tr key={org._id}>
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-brand-950">{org.name}</p>
                      <p className="font-mono text-xs text-slate-500">{org.slug}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <select
                        value={org.plan}
                        onChange={(e) => updatePlan.mutate({ id: org._id, plan: e.target.value })}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-brand-800"
                      >
                        <option value="starter">Starter</option>
                        <option value="growth">Growth</option>
                        <option value="enterprise">Enterprise</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                      {org.ordersCount} orders / {org.shipmentsCount} AWBs
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-brand-950">{formatCurrency(org.walletBalance)}</td>
                    <td className="px-5 py-3.5 text-right font-semibold text-emerald-700">{formatCurrency(org.shippingRevenue)}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={org.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      {org.slug !== 'speed-express-hq' ? (
                        <button
                          type="button"
                          onClick={() => setOrgTarget(org)}
                          className={`btn-secondary py-1.5 text-xs ${org.status === 'active' ? 'border-rose-200 text-rose-700' : 'border-emerald-200 text-emerald-700'}`}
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
      )}

      <ConfirmDialog
        open={Boolean(userTarget)}
        title={userTarget?.status === 'active' ? `Suspend user ${userTarget.email}?` : `Reactivate ${userTarget?.email ?? ''}?`}
        description="Suspended users are immediately blocked from making authenticated API requests."
        confirmLabel={userTarget?.status === 'active' ? 'Suspend User' : 'Activate User'}
        variant={userTarget?.status === 'active' ? 'danger' : 'primary'}
        loading={toggleUser.isPending}
        onConfirm={() => {
          if (userTarget) toggleUser.mutate({ id: userTarget._id, status: userTarget.status === 'active' ? 'suspended' : 'active' });
        }}
        onClose={() => setUserTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(orgTarget)}
        title={orgTarget?.status === 'active' ? `Suspend ${orgTarget.name}?` : `Reactivate ${orgTarget?.name ?? ''}?`}
        description="Suspending an organization blocks all members inside that workspace until reactivated."
        confirmLabel={orgTarget?.status === 'active' ? 'Suspend Org' : 'Activate Org'}
        variant={orgTarget?.status === 'active' ? 'danger' : 'primary'}
        loading={toggleOrg.isPending}
        onConfirm={() => {
          if (orgTarget) toggleOrg.mutate({ id: orgTarget._id, status: orgTarget.status === 'active' ? 'suspended' : 'active' });
        }}
        onClose={() => setOrgTarget(null)}
      />
    </div>
  );
}
