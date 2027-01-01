'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LogOut, MapPin, Plus, Shield, Trash2, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { CustomSelect } from '@/components/CustomSelect';
import { FieldError, RequiredMark } from '@/components/FieldError';
import {
  hasErrors,
  inputErrorClass,
  isValidEmail,
  isValidPhone,
  isValidPincode,
  type FieldErrors,
} from '@/lib/validation';
import { formatDateTime, formatStatusLabel } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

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

interface TeamMember {
  _id: string;
  role: string;
  status: string;
  userId: { name: string; email: string; phone: string };
}

interface AuditEntry {
  _id: string;
  action: string;
  actorEmail: string;
  outcome: string;
  createdAt: string;
}

export default function SettingsPage() {
  const qc = useQueryClient();
  const clearSession = useAuthStore((s) => s.clearSession);

  const [pickup, setPickup] = useState({
    label: '',
    contactName: '',
    phone: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [pickupErrors, setPickupErrors] = useState<FieldErrors<keyof typeof pickup>>({});

  const [invite, setInvite] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'operations',
  });
  const [inviteErrors, setInviteErrors] = useState<FieldErrors<keyof typeof invite>>({});

  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [deletePickupTarget, setDeletePickupTarget] = useState<PickupAddress | null>(null);

  const { data: pickups } = useQuery({
    queryKey: ['pickup-addresses'],
    queryFn: async () => (await api.get<{ items: PickupAddress[] }>('/organizations/pickup-addresses')).data.items,
  });

  const { data: team } = useQuery({
    queryKey: ['team'],
    queryFn: async () => (await api.get<{ items: TeamMember[] }>('/organizations/team')).data.items,
  });

  const { data: audits } = useQuery({
    queryKey: ['org-audits'],
    queryFn: async () => (await api.get<{ items: AuditEntry[] }>('/organizations/audit-logs')).data.items,
  });

  const addPickup = useMutation({
    mutationFn: async () => api.post('/organizations/pickup-addresses', pickup),
    onSuccess: () => {
      toast.success('Pickup warehouse added!');
      setPickup({ label: '', contactName: '', phone: '', addressLine1: '', city: '', state: '', pincode: '' });
      setPickupErrors({});
      qc.invalidateQueries({ queryKey: ['pickup-addresses'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to add warehouse'),
  });

  const deletePickup = useMutation({
    mutationFn: async (id: string) => api.del(`/organizations/pickup-addresses/${id}`),
    onSuccess: () => {
      toast.success('Pickup warehouse removed');
      setDeletePickupTarget(null);
      qc.invalidateQueries({ queryKey: ['pickup-addresses'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to delete warehouse'),
  });

  const inviteMember = useMutation({
    mutationFn: async () => api.post('/organizations/team', invite),
    onSuccess: () => {
      toast.success('Team member added to workspace!');
      setInvite({ name: '', email: '', phone: '', role: 'operations' });
      setInviteErrors({});
      qc.invalidateQueries({ queryKey: ['team'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to invite member'),
  });

  const validatePickupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: FieldErrors<keyof typeof pickup> = {};
    if (!pickup.label.trim()) next.label = 'Warehouse label required';
    if (!pickup.contactName.trim()) next.contactName = 'Contact name required';
    if (!isValidPhone(pickup.phone)) next.phone = 'Valid 10-digit phone required';
    if (pickup.addressLine1.trim().length < 5) next.addressLine1 = 'Full street address required';
    if (!isValidPincode(pickup.pincode)) next.pincode = '6-digit pincode required';
    if (!pickup.city.trim()) next.city = 'City required';
    if (!pickup.state.trim()) next.state = 'State required';
    setPickupErrors(next);
    if (hasErrors(next)) {
      toast.error('Please fill all required warehouse fields');
      return;
    }
    addPickup.mutate();
  };

  const validateInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: FieldErrors<keyof typeof invite> = {};
    if (!invite.name.trim()) next.name = 'Full name required';
    if (!isValidEmail(invite.email)) next.email = 'Valid email required';
    if (!isValidPhone(invite.phone)) next.phone = 'Valid 10-digit phone required';
    setInviteErrors(next);
    if (hasErrors(next)) {
      toast.error('Please fill all required team member fields');
      return;
    }
    inviteMember.mutate();
  };

  const logoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await api.post('/auth/logout-all');
      clearSession();
      toast.success('Signed out from all active devices');
      window.location.assign('/login');
    } catch {
      toast.error('Could not revoke all sessions');
      setLoggingOutAll(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-extrabold text-brand-950">Settings, Warehouses &amp; Team</h2>
          <p className="text-xs text-slate-500">
            Manage pickup addresses, RBAC team permissions, sessions, and security audit trail.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmLogoutAll(true)}
          className="btn-secondary border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" /> Logout All Devices
        </button>
      </div>

      {/* Pickup Addresses */}
      <div className="surface-card p-6">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-brand-950">
          <MapPin className="h-4 w-4 text-brand-600" /> Pickup Warehouses
        </h3>
        <div className="mb-5 grid gap-3 sm:grid-cols-2">
          {pickups?.map((p) => (
            <div key={p._id} className="rounded-xl border border-slate-200 bg-brand-50/30 p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-brand-950">{p.label}</span>
                <div className="flex items-center gap-1.5">
                  {p.isDefault && (
                    <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      Default
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setDeletePickupTarget(p)}
                    title="Delete warehouse"
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <p className="mt-1 text-xs text-slate-600">{p.addressLine1}</p>
              <p className="text-xs font-medium text-slate-700">
                {p.city}, {p.state} — {p.pincode} • {p.phone}
              </p>
            </div>
          ))}
        </div>

        <form
          noValidate
          onSubmit={validatePickupSubmit}
          className="grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3"
        >
          <div>
            <label className="label-text">Label <RequiredMark /></label>
            <input
              placeholder="Warehouse Label"
              className={`input-field ${inputErrorClass(pickupErrors.label)}`}
              value={pickup.label}
              onChange={(e) => {
                setPickup({ ...pickup, label: e.target.value });
                setPickupErrors((p) => ({ ...p, label: undefined }));
              }}
            />
            <FieldError message={pickupErrors.label} />
          </div>
          <div>
            <label className="label-text">Contact Name <RequiredMark /></label>
            <input
              placeholder="Contact Name"
              className={`input-field ${inputErrorClass(pickupErrors.contactName)}`}
              value={pickup.contactName}
              onChange={(e) => {
                setPickup({ ...pickup, contactName: e.target.value });
                setPickupErrors((p) => ({ ...p, contactName: undefined }));
              }}
            />
            <FieldError message={pickupErrors.contactName} />
          </div>
          <div>
            <label className="label-text">Phone <RequiredMark /></label>
            <input
              placeholder="Phone (10 digits)"
              className={`input-field ${inputErrorClass(pickupErrors.phone)}`}
              value={pickup.phone}
              onChange={(e) => {
                setPickup({ ...pickup, phone: e.target.value });
                setPickupErrors((p) => ({ ...p, phone: undefined }));
              }}
            />
            <FieldError message={pickupErrors.phone} />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Street Address <RequiredMark /></label>
            <input
              placeholder="Street Address"
              className={`input-field ${inputErrorClass(pickupErrors.addressLine1)}`}
              value={pickup.addressLine1}
              onChange={(e) => {
                setPickup({ ...pickup, addressLine1: e.target.value });
                setPickupErrors((p) => ({ ...p, addressLine1: undefined }));
              }}
            />
            <FieldError message={pickupErrors.addressLine1} />
          </div>
          <div>
            <label className="label-text">Pincode <RequiredMark /></label>
            <input
              maxLength={6}
              placeholder="Pincode"
              className={`input-field ${inputErrorClass(pickupErrors.pincode)}`}
              value={pickup.pincode}
              onChange={(e) => {
                setPickup({ ...pickup, pincode: e.target.value.replace(/\D/g, '') });
                setPickupErrors((p) => ({ ...p, pincode: undefined }));
              }}
            />
            <FieldError message={pickupErrors.pincode} />
          </div>
          <div>
            <label className="label-text">City <RequiredMark /></label>
            <input
              placeholder="City"
              className={`input-field ${inputErrorClass(pickupErrors.city)}`}
              value={pickup.city}
              onChange={(e) => {
                setPickup({ ...pickup, city: e.target.value });
                setPickupErrors((p) => ({ ...p, city: undefined }));
              }}
            />
            <FieldError message={pickupErrors.city} />
          </div>
          <div>
            <label className="label-text">State <RequiredMark /></label>
            <input
              placeholder="State"
              className={`input-field ${inputErrorClass(pickupErrors.state)}`}
              value={pickup.state}
              onChange={(e) => {
                setPickup({ ...pickup, state: e.target.value });
                setPickupErrors((p) => ({ ...p, state: undefined }));
              }}
            />
            <FieldError message={pickupErrors.state} />
          </div>
          <div className="flex items-end">
            <button type="submit" disabled={addPickup.isPending} className="btn-primary w-full">
              <Plus className="h-4 w-4" /> Add Warehouse
            </button>
          </div>
        </form>
      </div>

      {/* Team Members */}
      <div className="surface-card p-6">
        <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-brand-950">
          <Users className="h-4 w-4 text-brand-600" /> Team &amp; RBAC Roles
        </h3>
        <div className="mb-5 space-y-2.5">
          {team?.map((m) => (
            <div key={m._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm">
              <div>
                <p className="font-bold text-brand-950">{m.userId?.name}</p>
                <p className="text-xs text-slate-500">{m.userId?.email} • {m.userId?.phone}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                  {formatStatusLabel(m.role)}
                </span>
                <StatusBadge status={m.status} />
              </div>
            </div>
          ))}
        </div>

        <form
          noValidate
          onSubmit={validateInviteSubmit}
          className="grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-5"
        >
          <div>
            <input
              placeholder="Full Name *"
              className={`input-field ${inputErrorClass(inviteErrors.name)}`}
              value={invite.name}
              onChange={(e) => {
                setInvite({ ...invite, name: e.target.value });
                setInviteErrors((p) => ({ ...p, name: undefined }));
              }}
            />
            <FieldError message={inviteErrors.name} />
          </div>
          <div>
            <input
              type="email"
              placeholder="Work Email *"
              className={`input-field ${inputErrorClass(inviteErrors.email)}`}
              value={invite.email}
              onChange={(e) => {
                setInvite({ ...invite, email: e.target.value });
                setInviteErrors((p) => ({ ...p, email: undefined }));
              }}
            />
            <FieldError message={inviteErrors.email} />
          </div>
          <div>
            <input
              placeholder="Phone *"
              className={`input-field ${inputErrorClass(inviteErrors.phone)}`}
              value={invite.phone}
              onChange={(e) => {
                setInvite({ ...invite, phone: e.target.value });
                setInviteErrors((p) => ({ ...p, phone: undefined }));
              }}
            />
            <FieldError message={inviteErrors.phone} />
          </div>
          <div>
            <CustomSelect
              ariaLabel="Team member role"
              value={invite.role}
              onChange={(role) => setInvite({ ...invite, role })}
              options={[
                { value: 'admin', label: 'Admin', dotClass: 'bg-indigo-500', description: 'Full workspace control' },
                { value: 'manager', label: 'Manager', dotClass: 'bg-brand-500', description: 'Orders, team & reports' },
                { value: 'operations', label: 'Operations', dotClass: 'bg-sky-500', description: 'Dispatch & labels' },
                { value: 'finance', label: 'Finance', dotClass: 'bg-emerald-500', description: 'Wallet & GST invoices' },
                { value: 'support', label: 'Support', dotClass: 'bg-amber-500', description: 'Tracking & tickets' },
              ]}
            />
          </div>
          <div>
            <button type="submit" disabled={inviteMember.isPending} className="btn-primary w-full">
              Invite Member
            </button>
          </div>
        </form>
      </div>

      {/* Audit Logs */}
      <div className="surface-card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h3 className="flex items-center gap-2 text-base font-bold text-brand-950">
            <Shield className="h-4 w-4 text-brand-600" /> Workspace Audit Log
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="bg-brand-50/70 font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Outcome</th>
                <th className="px-5 py-3">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {audits?.map((a) => (
                <tr key={a._id}>
                  <td className="px-5 py-3 font-mono font-semibold text-brand-900">{a.action}</td>
                  <td className="px-5 py-3 text-slate-600">{a.actorEmail || 'system'}</td>
                  <td className="px-5 py-3"><StatusBadge status={a.outcome === 'success' ? 'active' : 'ndr'} /></td>
                  <td className="px-5 py-3 text-slate-500">{formatDateTime(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmLogoutAll}
        title="Logout from all devices?"
        description="This will immediately revoke every active session on phones, laptops, and browsers signed into your account."
        confirmLabel="Logout All Devices"
        variant="danger"
        loading={loggingOutAll}
        onConfirm={logoutAll}
        onClose={() => setConfirmLogoutAll(false)}
      />

      <ConfirmDialog
        open={Boolean(deletePickupTarget)}
        title={`Remove warehouse "${deletePickupTarget?.label ?? ''}"?`}
        description="Existing shipment labels won't be affected, but this address will no longer be selectable for new pickups."
        confirmLabel="Remove Warehouse"
        variant="danger"
        loading={deletePickup.isPending}
        onConfirm={() => {
          if (deletePickupTarget) deletePickup.mutate(deletePickupTarget._id);
        }}
        onClose={() => setDeletePickupTarget(null)}
      />
    </div>
  );
}
