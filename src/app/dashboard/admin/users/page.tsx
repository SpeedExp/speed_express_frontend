'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Building2,
  Check,
  KeyRound,
  Search,
  Shield,
  ShieldCheck,
  Store,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CustomSelect } from '@/components/CustomSelect';
import {
  ACCOUNT_TYPE_META,
  ADMIN_PERMISSION_OPTIONS,
  EMPLOYEE_PRESETS,
  resolveClientAccountType,
  type AccountType,
  type AdminPermission,
} from '@/lib/permissions';
import { useAuthStore } from '@/store/authStore';
import { formatCurrency, formatDateTime, formatStatusLabel } from '@/lib/utils';

interface AdminUser {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  status: string;
  isSuperAdmin: boolean;
  accountType?: AccountType;
  adminPermissions?: AdminPermission[];
  ordersCount: number;
  shippingSpend: number;
  lastLoginAt?: string;
  organizations: Array<{
    organizationId: string;
    name: string;
    role: string;
    walletBalance: number;
    plan: string;
  }>;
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

const ACCOUNT_ICONS: Record<AccountType, React.ComponentType<{ className?: string }>> = {
  super_admin: ShieldCheck,
  admin: Shield,
  employee: UserCog,
  seller: Store,
};

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const viewerType = resolveClientAccountType(currentUser);
  const isViewerSuperAdmin = viewerType === 'super_admin';
  const canSuspendOrManageOrgs = viewerType === 'super_admin' || viewerType === 'admin';

  const [tab, setTab] = useState<'users' | 'orgs'>('users');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');

  const [userTarget, setUserTarget] = useState<AdminUser | null>(null);
  const [orgTarget, setOrgTarget] = useState<AdminOrg | null>(null);

  // Role & Permissions Modal
  const [accessUser, setAccessUser] = useState<AdminUser | null>(null);
  const [nextAccountType, setNextAccountType] = useState<AccountType>('seller');
  const [nextPermissions, setNextPermissions] = useState<AdminPermission[]>([]);
  const [accessError, setAccessError] = useState('');

  const { data: users } = useQuery({
    queryKey: ['admin-users', search, typeFilter],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (typeFilter) qs.set('accountType', typeFilter);
      const query = qs.toString();
      return (await api.get<{ items: AdminUser[] }>(`/admin/users${query ? `?${query}` : ''}`)).data
        .items;
    },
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

  const updateUserRole = useMutation({
    mutationFn: async ({
      id,
      accountType,
      adminPermissions,
    }: {
      id: string;
      accountType: AccountType;
      adminPermissions: AdminPermission[];
    }) => api.patch(`/admin/users/${id}/role`, { accountType, adminPermissions }),
    onSuccess: (_r, v) => {
      const meta = ACCOUNT_TYPE_META[v.accountType];
      toast.success(
        v.accountType === 'employee'
          ? `Updated to Employee with ${v.adminPermissions.length} permission(s)!`
          : `User account changed to ${meta.label}!`,
      );
      setAccessUser(null);
      setAccessError('');
      qc.invalidateQueries({ queryKey: ['admin-users'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Role update failed'),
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
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Plan update failed'),
  });

  const openAccessModal = (user: AdminUser) => {
    const resolved = resolveClientAccountType(user);
    setAccessUser(user);
    setNextAccountType(resolved);
    setNextPermissions(
      resolved === 'employee'
        ? (user.adminPermissions ?? [])
        : [...EMPLOYEE_PRESETS[0].permissions],
    );
    setAccessError('');
  };

  const togglePermission = (perm: AdminPermission) => {
    setNextPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm],
    );
    setAccessError('');
  };

  const handleSaveAccess = () => {
    if (!accessUser) return;
    if (nextAccountType === 'employee' && nextPermissions.length === 0) {
      setAccessError('Select at least one permission for this Employee account.');
      return;
    }
    updateUserRole.mutate({
      id: accessUser._id,
      accountType: nextAccountType,
      adminPermissions: nextAccountType === 'employee' ? nextPermissions : [],
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-brand-950">Users &amp; Organizations</h2>
          <p className="text-xs text-slate-500">
            Manage <strong>Super Admin</strong>, <strong>Admin</strong>,{' '}
            <strong>Employee</strong> (custom permissions), and <strong>Seller</strong> accounts.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('users')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold ${
              tab === 'users' ? 'bg-brand-600 text-white' : 'text-slate-600'
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Users ({users?.length ?? 0})
          </button>
          <button
            type="button"
            onClick={() => setTab('orgs')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold ${
              tab === 'orgs' ? 'bg-brand-600 text-white' : 'text-slate-600'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" /> Organizations ({orgs?.length ?? 0})
          </button>
        </div>
      </div>

      {/* Role Legend Strip */}
      {tab === 'users' && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {(['super_admin', 'admin', 'employee', 'seller'] as AccountType[]).map((type) => {
            const meta = ACCOUNT_TYPE_META[type];
            const Icon = ACCOUNT_ICONS[type];
            const active = typeFilter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setTypeFilter(active ? '' : type)}
                className={`surface-card p-3.5 text-left transition hover:border-brand-300 ${
                  active ? 'border-brand-500 ring-2 ring-brand-500/20' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {meta.label}
                  </span>
                  {active && (
                    <span className="text-[10px] font-bold uppercase text-brand-600">Filtered</span>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] leading-snug text-slate-500">{meta.description}</p>
              </button>
            );
          })}
        </div>
      )}

      {tab === 'users' ? (
        <>
          <div className="surface-card grid gap-3 p-4 sm:grid-cols-3">
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name, email, or phone…"
                className="input-field pl-10"
              />
            </div>
            <CustomSelect
              ariaLabel="Filter by account type"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: '', label: 'All Account Types', dotClass: 'bg-slate-400' },
                { value: 'super_admin', label: 'Super Admin', dotClass: 'bg-cyanbrand-500' },
                { value: 'admin', label: 'Admin', dotClass: 'bg-indigo-500' },
                { value: 'employee', label: 'Employee', dotClass: 'bg-sky-500' },
                { value: 'seller', label: 'Seller', dotClass: 'bg-emerald-500' },
              ]}
            />
          </div>

          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1040px] text-left text-sm">
                <thead className="bg-brand-50/70 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="whitespace-nowrap px-5 py-3">User</th>
                    <th className="whitespace-nowrap px-5 py-3">Account Type</th>
                    <th className="whitespace-nowrap px-5 py-3">Workspace / Role</th>
                    <th className="whitespace-nowrap px-5 py-3">Orders</th>
                    <th className="whitespace-nowrap px-5 py-3">Spend</th>
                    <th className="whitespace-nowrap px-5 py-3">Status</th>
                    <th className="whitespace-nowrap px-5 py-3">Last Login</th>
                    <th className="whitespace-nowrap px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users?.map((u) => {
                    const isSelf = currentUser?.id === u._id || currentUser?.email === u.email;
                    const uType = resolveClientAccountType(u);
                    const meta = ACCOUNT_TYPE_META[uType];
                    const Icon = ACCOUNT_ICONS[uType];
                    const canSuspendTarget =
                      canSuspendOrManageOrgs &&
                      !isSelf &&
                      (isViewerSuperAdmin || (uType !== 'super_admin' && uType !== 'admin'));

                    return (
                      <tr key={u._id} className="hover:bg-brand-50/30">
                        <td className="px-5 py-3.5">
                          <p className="font-bold text-brand-950">{u.name}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${meta.badgeClass}`}
                            >
                              <Icon className="h-3.5 w-3.5" /> {meta.label}
                            </span>
                            {uType === 'employee' && (
                              <span className="text-[10px] font-semibold text-sky-700">
                                {u.adminPermissions?.length ?? 0} of {ADMIN_PERMISSION_OPTIONS.length}{' '}
                                perms
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          {u.organizations[0] ? (
                            <>
                              <p className="font-semibold text-slate-900">
                                {u.organizations[0].name}
                              </p>
                              <p className="text-slate-500">
                                {formatStatusLabel(u.organizations[0].role)}
                              </p>
                            </>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 font-bold text-brand-900">
                          {u.ordersCount}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-brand-950">
                          {formatCurrency(u.shippingSpend)}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <StatusBadge status={u.status} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                          {formatDateTime(u.lastLoginAt)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {isSelf ? (
                            <span className="inline-flex h-8 items-center rounded-full bg-brand-50 px-3 text-xs font-bold text-brand-700">
                              You ({meta.shortLabel})
                            </span>
                          ) : (
                            <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap">
                              {isViewerSuperAdmin && (
                                <button
                                  type="button"
                                  onClick={() => openAccessModal(u)}
                                  className="btn-secondary h-8 shrink-0 whitespace-nowrap border-brand-200 px-2.5 py-0 text-xs text-brand-700 hover:bg-brand-50"
                                >
                                  <KeyRound className="h-3.5 w-3.5" /> Manage Access
                                </button>
                              )}
                              {canSuspendTarget ? (
                                <button
                                  type="button"
                                  onClick={() => setUserTarget(u)}
                                  className={`btn-secondary h-8 shrink-0 whitespace-nowrap px-2.5 py-0 text-xs ${
                                    u.status === 'active'
                                      ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                                      : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                  }`}
                                >
                                  {u.status === 'active' ? 'Suspend' : 'Activate'}
                                </button>
                              ) : (
                                !isViewerSuperAdmin && (
                                  <span className="text-[11px] font-medium text-slate-400">
                                    View Only
                                  </span>
                                )
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {users && users.length === 0 && (
                    <tr>
                      <td colSpan={8} className="px-5 py-10 text-center text-sm text-slate-500">
                        No users match this filter.
                      </td>
                    </tr>
                  )}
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
                      {canSuspendOrManageOrgs ? (
                        <CustomSelect
                          ariaLabel="Organization plan"
                          value={org.plan}
                          onChange={(plan) => updatePlan.mutate({ id: org._id, plan })}
                          options={[
                            { value: 'starter', label: 'Starter', dotClass: 'bg-slate-400' },
                            { value: 'growth', label: 'Growth', dotClass: 'bg-brand-600' },
                            { value: 'enterprise', label: 'Enterprise', dotClass: 'bg-emerald-500' },
                          ]}
                          className="w-36"
                        />
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-700">
                          {org.plan}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                      {org.ordersCount} orders / {org.shipmentsCount} AWBs
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-brand-950">
                      {formatCurrency(org.walletBalance)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-emerald-700">
                      {formatCurrency(org.shippingRevenue)}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={org.status} />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {canSuspendOrManageOrgs && org.slug !== 'speed-express-hq' ? (
                        <button
                          type="button"
                          onClick={() => setOrgTarget(org)}
                          className={`btn-secondary py-1.5 text-xs ${
                            org.status === 'active'
                              ? 'border-rose-200 text-rose-700'
                              : 'border-emerald-200 text-emerald-700'
                          }`}
                        >
                          {org.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">
                          {org.slug === 'speed-express-hq' ? 'HQ' : 'View Only'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Manage Role & Employee Permissions Modal */}
      {accessUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-xs">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-lg font-extrabold text-brand-950">
                  <KeyRound className="h-5 w-5 text-brand-600" /> Manage User Access &amp; Permissions
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  <strong>{accessUser.name}</strong> ({accessUser.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccessUser(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              {/* 4 Account Type Cards */}
              <div>
                <p className="label-text">Select Account Type</p>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                  {(['super_admin', 'admin', 'employee', 'seller'] as AccountType[]).map((type) => {
                    const meta = ACCOUNT_TYPE_META[type];
                    const Icon = ACCOUNT_ICONS[type];
                    const active = nextAccountType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setNextAccountType(type);
                          setAccessError('');
                        }}
                        className={`relative rounded-xl border p-3.5 text-left transition ${
                          active
                            ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-500/20'
                            : 'border-slate-200 bg-white hover:border-brand-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${meta.badgeClass}`}
                          >
                            <Icon className="h-3.5 w-3.5" /> {meta.label}
                          </span>
                          {active && (
                            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white">
                              <Check className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          {meta.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Granular Employee Permissions */}
              {nextAccountType === 'employee' && (
                <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-sky-900">
                        Employee Permissions ({nextPermissions.length} of{' '}
                        {ADMIN_PERMISSION_OPTIONS.length})
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Tick only the admin modules this employee is allowed to open and use.
                      </p>
                    </div>
                  </div>

                  {/* Quick Presets */}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Presets:
                    </span>
                    {EMPLOYEE_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setNextPermissions([...preset.permissions]);
                          setAccessError('');
                        }}
                        className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-bold text-sky-800 transition hover:bg-sky-100"
                      >
                        {preset.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setNextPermissions(ADMIN_PERMISSION_OPTIONS.map((o) => o.key));
                        setAccessError('');
                      }}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={() => setNextPermissions([])}
                      className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Clear
                    </button>
                  </div>

                  {/* Checkboxes */}
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {ADMIN_PERMISSION_OPTIONS.map((opt) => {
                      const checked = nextPermissions.includes(opt.key);
                      return (
                        <label
                          key={opt.key}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-xl border bg-white p-3 text-xs transition ${
                            checked
                              ? 'border-brand-400 ring-1 ring-brand-500/20'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePermission(opt.key)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                          />
                          <span>
                            <span className="block font-bold text-brand-950">{opt.label}</span>
                            <span className="block text-[11px] text-slate-500">
                              {opt.description}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {accessError && (
                    <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                      {accessError}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setAccessUser(null)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={updateUserRole.isPending}
                  onClick={handleSaveAccess}
                  className="btn-primary"
                >
                  {updateUserRole.isPending ? 'Saving…' : 'Save Access Settings'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(userTarget)}
        title={
          userTarget?.status === 'active'
            ? `Suspend user ${userTarget.email}?`
            : `Reactivate ${userTarget?.email ?? ''}?`
        }
        description="Suspended users are immediately blocked from making authenticated API requests."
        confirmLabel={userTarget?.status === 'active' ? 'Suspend User' : 'Activate User'}
        variant={userTarget?.status === 'active' ? 'danger' : 'primary'}
        loading={toggleUser.isPending}
        onConfirm={() => {
          if (userTarget)
            toggleUser.mutate({
              id: userTarget._id,
              status: userTarget.status === 'active' ? 'suspended' : 'active',
            });
        }}
        onClose={() => setUserTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(orgTarget)}
        title={
          orgTarget?.status === 'active'
            ? `Suspend ${orgTarget.name}?`
            : `Reactivate ${orgTarget?.name ?? ''}?`
        }
        description="Suspending an organization blocks all members inside that workspace until reactivated."
        confirmLabel={orgTarget?.status === 'active' ? 'Suspend Org' : 'Activate Org'}
        variant={orgTarget?.status === 'active' ? 'danger' : 'primary'}
        loading={toggleOrg.isPending}
        onConfirm={() => {
          if (orgTarget)
            toggleOrg.mutate({
              id: orgTarget._id,
              status: orgTarget.status === 'active' ? 'suspended' : 'active',
            });
        }}
        onClose={() => setOrgTarget(null)}
      />
    </div>
  );
}
