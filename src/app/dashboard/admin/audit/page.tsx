'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScrollText, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { formatDateTime } from '@/lib/utils';

interface AuditRow {
  _id: string;
  action: string;
  resource: string;
  resourceId?: string;
  actorEmail?: string;
  outcome: string;
  ipAddress?: string;
  organizationId?: { name: string } | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export default function AdminAuditPage() {
  const [action, setAction] = useState('');
  const [actorEmail, setActorEmail] = useState('');
  const [outcome, setOutcome] = useState('');

  const { data: rows, isLoading } = useQuery({
    queryKey: ['admin-audit-logs', action, actorEmail, outcome],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (action) qs.set('action', action);
      if (actorEmail) qs.set('actorEmail', actorEmail);
      if (outcome) qs.set('outcome', outcome);
      return (await api.get<AuditRow[]>(`/admin/audit-logs?${qs.toString()}`)).data;
    },
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-950">
          <ScrollText className="h-5 w-5 text-brand-600" /> Platform Security &amp; Audit Logs
        </h2>
        <p className="text-xs text-slate-500">
          Immutable log of logins, wallet adjustments, rate changes, order actions, and admin overrides.
        </p>
      </div>

      <div className="surface-card grid gap-3 p-4 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input value={action} onChange={(e) => setAction(e.target.value)} placeholder="Filter by action (e.g. admin., auth.)" className="input-field pl-10" />
        </div>
        <input value={actorEmail} onChange={(e) => setActorEmail(e.target.value)} placeholder="Filter by actor email…" className="input-field" />
        <select className="input-field" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
          <option value="">All Outcomes</option>
          <option value="success">Success</option>
          <option value="failure">Failure</option>
          <option value="denied">Denied</option>
        </select>
      </div>

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="bg-brand-50/70 font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Time</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Workspace</th>
                <th className="px-5 py-3">Outcome</th>
                <th className="px-5 py-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading && <tr><td colSpan={6} className="px-5 py-10 text-center text-slate-400">Loading audit stream…</td></tr>}
              {rows?.map((r) => (
                <tr key={r._id} className="hover:bg-brand-50/30">
                  <td className="px-5 py-3 text-slate-500">{formatDateTime(r.createdAt)}</td>
                  <td className="px-5 py-3 font-mono font-bold text-brand-900">{r.action}</td>
                  <td className="px-5 py-3 text-slate-700">{r.actorEmail || 'system'}</td>
                  <td className="px-5 py-3 text-slate-600">{r.organizationId?.name || 'Platform'}</td>
                  <td className="px-5 py-3"><StatusBadge status={r.outcome === 'success' ? 'active' : 'ndr'} /></td>
                  <td className="px-5 py-3 font-mono text-slate-500">{r.ipAddress || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
