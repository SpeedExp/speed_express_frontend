'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Mail, ScrollText, Search, Send } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { CustomSelect } from '@/components/CustomSelect';
import { resolveClientAccountType } from '@/lib/permissions';
import { useAuthStore } from '@/store/authStore';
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
  createdAt: string;
}

interface EmailLogRow {
  _id: string;
  template: string;
  to: string;
  subject: string;
  referenceId?: string;
  provider: string;
  status: 'sent' | 'failed';
  error?: string;
  organizationId?: { name: string } | null;
  createdAt: string;
}

const TEMPLATE_LABELS: Record<string, string> = {
  welcome: 'Welcome',
  order_created_seller: 'Order (Seller)',
  order_created_customer: 'Order (Customer)',
  shipment_booked_invoice: 'Booked + Invoice',
  shipment_booked_customer: 'Dispatched (Cust)',
  shipment_status: 'Status Update',
  test: 'Test Email',
  otp: 'OTP',
  other: 'Other',
};

export default function AdminAuditPage() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const viewerType = resolveClientAccountType(user);
  const canSendTest = viewerType === 'super_admin' || viewerType === 'admin';

  const [tab, setTab] = useState<'audit' | 'emails'>('audit');
  const [action, setAction] = useState('');
  const [actorEmail, setActorEmail] = useState('');
  const [outcome, setOutcome] = useState('');

  const [emailStatus, setEmailStatus] = useState('');
  const [emailTemplate, setEmailTemplate] = useState('');
  const [testTo, setTestTo] = useState(user?.email || '');

  const { data: rows, isLoading } = useQuery({
    queryKey: ['admin-audit-logs', action, actorEmail, outcome],
    enabled: tab === 'audit',
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (action) qs.set('action', action);
      if (actorEmail) qs.set('actorEmail', actorEmail);
      if (outcome) qs.set('outcome', outcome);
      return (await api.get<AuditRow[]>(`/admin/audit-logs?${qs.toString()}`)).data;
    },
  });

  const { data: emailData, isLoading: loadingEmails } = useQuery({
    queryKey: ['admin-email-logs', emailStatus, emailTemplate],
    enabled: tab === 'emails',
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (emailStatus) qs.set('status', emailStatus);
      if (emailTemplate) qs.set('template', emailTemplate);
      return (
        await api.get<{
          provider: string;
          from: string;
          configured: boolean;
          items: EmailLogRow[];
        }>(`/admin/emails?${qs.toString()}`)
      ).data;
    },
  });

  const sendTestMutation = useMutation({
    mutationFn: async () =>
      api.post<{ status: string; provider: string; error?: string }>('/admin/emails/test', {
        to: testTo.trim(),
      }),
    onSuccess: (res) => {
      if (res.data.status === 'sent') {
        toast.success(
          res.data.provider === 'console'
            ? 'Test email logged (console dev mode). Add Resend or SMTP env vars to send real inbox emails.'
            : `Test email sent via ${res.data.provider.toUpperCase()}!`,
        );
      } else {
        toast.error(res.data.error || 'Failed to deliver test email');
      }
      qc.invalidateQueries({ queryKey: ['admin-email-logs'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Test email failed'),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-brand-950">
            {tab === 'audit' ? (
              <ScrollText className="h-5 w-5 text-brand-600" />
            ) : (
              <Mail className="h-5 w-5 text-brand-600" />
            )}
            {tab === 'audit' ? 'Platform Security & Audit Logs' : 'Transactional Email Logs'}
          </h2>
          <p className="text-xs text-slate-500">
            {tab === 'audit'
              ? 'Immutable log of logins, wallet adjustments, rate changes, order actions, and admin overrides.'
              : 'Monitor welcome emails, order confirmations, shipment booking alerts, and GST invoices.'}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setTab('audit')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold ${
              tab === 'audit' ? 'bg-brand-600 text-white' : 'text-slate-600'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" /> Security Audit
          </button>
          <button
            type="button"
            onClick={() => setTab('emails')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold ${
              tab === 'emails' ? 'bg-brand-600 text-white' : 'text-slate-600'
            }`}
          >
            <Mail className="h-3.5 w-3.5" /> Email Logs
          </button>
        </div>
      </div>

      {tab === 'audit' ? (
        <>
          <div className="surface-card grid gap-3 p-4 sm:grid-cols-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={action}
                onChange={(e) => setAction(e.target.value)}
                placeholder="Filter by action (e.g. admin., auth.)"
                className="input-field pl-10"
              />
            </div>
            <input
              value={actorEmail}
              onChange={(e) => setActorEmail(e.target.value)}
              placeholder="Filter by actor email…"
              className="input-field"
            />
            <CustomSelect
              ariaLabel="Filter by outcome"
              value={outcome}
              onChange={setOutcome}
              options={[
                { value: '', label: 'All Outcomes', dotClass: 'bg-slate-400' },
                { value: 'success', label: 'Success', dotClass: 'bg-emerald-500' },
                { value: 'failure', label: 'Failure', dotClass: 'bg-rose-500' },
                { value: 'denied', label: 'Denied', dotClass: 'bg-amber-500' },
              ]}
            />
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
                  {isLoading && (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        Loading audit stream…
                      </td>
                    </tr>
                  )}
                  {rows?.map((r) => (
                    <tr key={r._id} className="hover:bg-brand-50/30">
                      <td className="px-5 py-3 text-slate-500">{formatDateTime(r.createdAt)}</td>
                      <td className="px-5 py-3 font-mono font-bold text-brand-900">{r.action}</td>
                      <td className="px-5 py-3 text-slate-700">{r.actorEmail || 'system'}</td>
                      <td className="px-5 py-3 text-slate-600">
                        {r.organizationId?.name || 'Platform'}
                      </td>
                      <td className="px-5 py-3">
                        <StatusBadge status={r.outcome === 'success' ? 'active' : 'ndr'} />
                      </td>
                      <td className="px-5 py-3 font-mono text-slate-500">{r.ipAddress || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Provider Status + Test Email */}
          <div className="surface-card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
            <div className="space-y-1 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-brand-950">Active Provider:</span>
                <span className="rounded-full bg-brand-100 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase text-brand-800">
                  {emailData?.provider || 'console'}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    emailData?.provider === 'console'
                      ? 'bg-amber-50 text-amber-800'
                      : emailData?.configured
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-rose-50 text-rose-700'
                  }`}
                >
                  {emailData?.provider === 'console'
                    ? 'Dev Console Mode (No Inbox Delivery)'
                    : emailData?.configured
                      ? 'Configured'
                      : 'Missing Credentials'}
                </span>
              </div>
              <p className="text-slate-500">
                From: <strong className="font-mono text-slate-700">{emailData?.from || 'speedexpress072@gmail.com'}</strong>
                {emailData?.provider === 'console' &&
                  ' • Set EMAIL_PROVIDER=resend or EMAIL_PROVIDER=smtp in backend .env to send real emails.'}
              </p>
            </div>

            {canSendTest && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!testTo.trim()) {
                    toast.error('Enter an email address to test');
                    return;
                  }
                  sendTestMutation.mutate();
                }}
                className="flex w-full max-w-md items-center gap-2"
              >
                <input
                  type="email"
                  value={testTo}
                  onChange={(e) => setTestTo(e.target.value)}
                  placeholder="test@yourmail.com"
                  className="input-field py-2 text-xs"
                />
                <button
                  type="submit"
                  disabled={sendTestMutation.isPending}
                  className="btn-primary h-[38px] shrink-0 whitespace-nowrap px-3.5 text-xs"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sendTestMutation.isPending ? 'Sending…' : 'Send Test'}
                </button>
              </form>
            )}
          </div>

          <div className="surface-card grid gap-3 p-4 sm:grid-cols-2">
            <CustomSelect
              ariaLabel="Filter by email template"
              value={emailTemplate}
              onChange={setEmailTemplate}
              options={[
                { value: '', label: 'All Email Types' },
                { value: 'welcome', label: 'Welcome Email' },
                { value: 'order_created_seller', label: 'Order Created (Seller)' },
                { value: 'order_created_customer', label: 'Order Confirmed (Customer)' },
                { value: 'shipment_booked_invoice', label: 'Shipment Booked + Invoice' },
                { value: 'shipment_booked_customer', label: 'Dispatched (Customer)' },
                { value: 'shipment_status', label: 'Status Updates' },
                { value: 'test', label: 'Test Emails' },
              ]}
            />
            <CustomSelect
              ariaLabel="Filter by delivery status"
              value={emailStatus}
              onChange={setEmailStatus}
              options={[
                { value: '', label: 'All Statuses', dotClass: 'bg-slate-400' },
                { value: 'sent', label: 'Sent', dotClass: 'bg-emerald-500' },
                { value: 'failed', label: 'Failed', dotClass: 'bg-rose-500' },
              ]}
            />
          </div>

          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="bg-brand-50/70 font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Time</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Recipient</th>
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-5 py-3">Provider</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingEmails && (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                        Loading email logs…
                      </td>
                    </tr>
                  )}
                  {emailData?.items.map((row) => (
                    <tr key={row._id} className="hover:bg-brand-50/30">
                      <td className="whitespace-nowrap px-5 py-3 text-slate-500">
                        {formatDateTime(row.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <span className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-800">
                          {TEMPLATE_LABELS[row.template] || row.template}
                        </span>
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-800">{row.to}</td>
                      <td className="px-5 py-3 text-slate-700">
                        <p className="max-w-xs truncate font-medium">{row.subject}</p>
                        {row.error && (
                          <p className="mt-0.5 text-[11px] text-rose-600">{row.error}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 font-mono uppercase text-slate-500">
                        {row.provider}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3">
                        <StatusBadge status={row.status === 'sent' ? 'active' : 'ndr'} />
                      </td>
                    </tr>
                  ))}
                  {!loadingEmails && (!emailData || emailData.items.length === 0) && (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                        No emails logged yet. Create an order, book a shipment, or send a test email above.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
