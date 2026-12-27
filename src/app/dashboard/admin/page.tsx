'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  ClipboardList,
  Database,
  LifeBuoy,
  ReceiptIndianRupee,
  Server,
  ShieldAlert,
  SlidersHorizontal,
  Truck,
  Users,
  Wallet,
  Zap,
} from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrency, formatDateTime } from '@/lib/utils';

interface AdminOverview {
  metrics: {
    totalOrganizations: number;
    totalUsers: number;
    totalOrders: number;
    ordersToday: number;
    totalShipments: number;
    openNdrs: number;
    openTickets: number;
    platformShippingRevenue: number;
    totalWalletLiability: number;
    activeCodPipeline: number;
  };
  trend: Array<{ date: string; label: string; orders: number; value: number }>;
  courierMix: Array<{ serviceName: string; shipments: number; revenue: number }>;
  systemHealth: {
    database: string;
    cacheMode: string;
    queueMode: string;
    uptimeSeconds: number;
  };
  organizations: Array<{
    _id: string;
    name: string;
    slug: string;
    plan: string;
    status: string;
    walletBalance: number;
    createdAt: string;
  }>;
  auditLogs: Array<{
    _id: string;
    action: string;
    actorEmail: string;
    outcome: string;
    createdAt: string;
  }>;
}

export default function SuperAdminOverviewPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get<AdminOverview>('/admin/overview')).data,
  });

  if (isLoading) return <div className="p-8 text-center text-slate-500">Loading platform control tower…</div>;
  if (error || !data) {
    return (
      <div className="surface-card p-8 text-center text-sm text-rose-600">
        Super Admin privileges are required to view this control tower.
      </div>
    );
  }

  const m = data.metrics;
  const kpis = [
    { label: 'Orders Today', value: m.ordersToday, sub: `${m.totalOrders} total received`, icon: ClipboardList, href: '/dashboard/admin/orders', accent: 'bg-brand-50 text-brand-600' },
    { label: 'Shipping Revenue', value: formatCurrency(m.platformShippingRevenue), sub: `${m.totalShipments} AWBs booked`, icon: ReceiptIndianRupee, href: '/dashboard/admin/transactions', accent: 'bg-emerald-50 text-emerald-600' },
    { label: 'Wallet Liability', value: formatCurrency(m.totalWalletLiability), sub: `COD pipe: ${formatCurrency(m.activeCodPipeline)}`, icon: Wallet, href: '/dashboard/admin/transactions', accent: 'bg-sky-50 text-sky-600' },
    { label: 'Open Exceptions', value: m.openNdrs + m.openTickets, sub: `${m.openNdrs} NDR • ${m.openTickets} tickets`, icon: AlertTriangle, href: '/dashboard/admin/tickets', accent: 'bg-orange-50 text-orange-600' },
    { label: 'Organizations', value: m.totalOrganizations, sub: 'Active tenant workspaces', icon: Building2, href: '/dashboard/admin/users', accent: 'bg-indigo-50 text-indigo-600' },
    { label: 'Registered Users', value: m.totalUsers, sub: 'Across all roles', icon: Users, href: '/dashboard/admin/users', accent: 'bg-cyan-50 text-cyan-700' },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-brand-950 via-brand-900 to-brand-700 p-6 text-white shadow-card sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cyanbrand-400">
            <ShieldAlert className="h-4 w-4" /> Super Admin Control Tower
          </p>
          <h2 className="mt-1 text-2xl font-extrabold">Speed Express Operations Hub</h2>
          <p className="mt-1 text-xs text-brand-100 sm:text-sm">
            Real-time orders, dynamic rate markups, per-user wallet ledger, and platform health.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/admin/rates" className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Manage Rates
          </Link>
          <Link href="/dashboard/admin/orders" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-brand-900 hover:bg-brand-50">
            All Orders <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {kpis.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="surface-card group p-5 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-card"
            >
              <div className="flex items-start justify-between">
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <div className={`rounded-xl p-2 ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 text-2xl font-extrabold text-brand-950">{card.value}</p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </Link>
          );
        })}
      </div>

      {/* Infra Health Strip */}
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

      {/* 7-day trend + Courier mix */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface-card p-5 lg:col-span-2">
          <div className="mb-4">
            <h3 className="text-base font-bold text-brand-950">Platform Order Volume (7 Days)</h3>
            <p className="text-xs text-slate-500">All orders received across every business account</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend}>
                <defs>
                  <linearGradient id="adminBlue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#006ec2" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#006ec2" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #bae0fd' }} />
                <Area type="monotone" dataKey="orders" stroke="#006ec2" strokeWidth={2.5} fill="url(#adminBlue)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-5">
          <h3 className="text-base font-bold text-brand-950">Courier Mix</h3>
          <p className="text-xs text-slate-500">Share by booked shipments &amp; revenue</p>
          <div className="mt-4 space-y-3">
            {data.courierMix.map((c) => (
              <div key={c.serviceName} className="rounded-xl border border-slate-100 bg-brand-50/40 p-3">
                <div className="flex items-center justify-between text-xs font-bold text-brand-950">
                  <span className="truncate">{c.serviceName}</span>
                  <span>{formatCurrency(c.revenue)}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">{c.shipments} shipments</p>
              </div>
            ))}
            {data.courierMix.length === 0 && (
              <p className="text-xs text-slate-500">No shipments booked yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Nav Actions */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { href: '/dashboard/admin/orders', label: 'All Orders Received', icon: ClipboardList },
          { href: '/dashboard/admin/shipments', label: 'All Shipments & Overrides', icon: Truck },
          { href: '/dashboard/admin/transactions', label: 'Per-User Transaction Logs', icon: ReceiptIndianRupee },
          { href: '/dashboard/admin/tickets', label: 'Support Tickets Desk', icon: LifeBuoy },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="surface-card flex items-center justify-between p-4 text-sm font-bold text-brand-900 transition hover:border-brand-300 hover:bg-brand-50/50"
            >
              <span className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-brand-600" /> {item.label}
              </span>
              <ArrowRight className="h-4 w-4 text-brand-500" />
            </Link>
          );
        })}
      </div>

      {/* Recent Audits */}
      <div className="surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-brand-950">Latest Security &amp; Ops Events</h3>
          <Link href="/dashboard/admin/audit" className="text-xs font-bold text-brand-600 hover:underline">
            View Full Audit Log →
          </Link>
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
              {data.auditLogs.slice(0, 8).map((a) => (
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
