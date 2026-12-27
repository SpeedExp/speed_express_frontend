'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LogOut, MapPin, Plus, Shield, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDateTime, formatStatusLabel } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';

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
  const router = useRouter();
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

  const [invite, setInvite] = useState({
    name: '',
    email: '',
    phone: '',
    role: 'operations',
  });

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
      qc.invalidateQueries({ queryKey: ['pickup-addresses'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to add warehouse'),
  });

  const inviteMember = useMutation({
    mutationFn: async () => api.post('/organizations/team', invite),
    onSuccess: () => {
      toast.success('Team member added to workspace!');
      setInvite({ name: '', email: '', phone: '', role: 'operations' });
      qc.invalidateQueries({ queryKey: ['team'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Failed to invite member'),
  });

  const logoutAll = async () => {
    try {
      await api.post('/auth/logout-all');
      clearSession();
      toast.success('Signed out from all active devices');
      router.replace('/login');
    } catch {
      toast.error('Could not revoke all sessions');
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
        <button type="button" onClick={logoutAll} className="btn-secondary border-rose-200 text-xs text-rose-700 hover:bg-rose-50">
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
              <div className="flex items-center justify-between">
                <span className="font-bold text-brand-950">{p.label}</span>
                {p.isDefault && (
                  <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    Default
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-600">{p.addressLine1}</p>
              <p className="text-xs font-medium text-slate-700">
                {p.city}, {p.state} — {p.pincode} • {p.phone}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addPickup.mutate();
          }}
          className="grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-3"
        >
          <input required placeholder="Warehouse Label" className="input-field" value={pickup.label} onChange={(e) => setPickup({ ...pickup, label: e.target.value })} />
          <input required placeholder="Contact Name" className="input-field" value={pickup.contactName} onChange={(e) => setPickup({ ...pickup, contactName: e.target.value })} />
          <input required placeholder="Phone (10 digits)" className="input-field" value={pickup.phone} onChange={(e) => setPickup({ ...pickup, phone: e.target.value })} />
          <input required placeholder="Street Address" className="input-field sm:col-span-2" value={pickup.addressLine1} onChange={(e) => setPickup({ ...pickup, addressLine1: e.target.value })} />
          <input required maxLength={6} placeholder="Pincode" className="input-field" value={pickup.pincode} onChange={(e) => setPickup({ ...pickup, pincode: e.target.value.replace(/\D/g, '') })} />
          <input required placeholder="City" className="input-field" value={pickup.city} onChange={(e) => setPickup({ ...pickup, city: e.target.value })} />
          <input required placeholder="State" className="input-field" value={pickup.state} onChange={(e) => setPickup({ ...pickup, state: e.target.value })} />
          <button type="submit" disabled={addPickup.isPending} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Warehouse
          </button>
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
          onSubmit={(e) => {
            e.preventDefault();
            inviteMember.mutate();
          }}
          className="grid gap-3 border-t border-slate-100 pt-5 sm:grid-cols-5"
        >
          <input required placeholder="Full Name" className="input-field" value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} />
          <input required type="email" placeholder="Work Email" className="input-field" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} />
          <input required placeholder="Phone" className="input-field" value={invite.phone} onChange={(e) => setInvite({ ...invite, phone: e.target.value })} />
          <select className="input-field" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
            <option value="admin">Admin</option>
            <option value="manager">Manager</option>
            <option value="operations">Operations</option>
            <option value="finance">Finance</option>
            <option value="support">Support</option>
          </select>
          <button type="submit" disabled={inviteMember.isPending} className="btn-primary">
            Invite Member
          </button>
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
    </div>
  );
}
