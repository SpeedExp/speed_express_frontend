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
  CheckCircle2,
  Package,
  Truck,
  Wallet,
} from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { formatCurrency, formatDate } from '@/lib/utils';

interface DashboardData {
  kpis: {
    totalOrders: number;
    readyToShip: number;
    totalShipments: number;
    inTransit: number;
    delivered: number;
    openNdr: number;
    rto: number;
    walletBalance: number;
    pendingCod: number;
    deliverySuccessRate: number;
  };
  trend: Array<{ date: string; label: string; shipments: number; spend: number }>;
  recentShipments: Array<{
    _id: string;
    awb: string;
    orderNumber: string;
    serviceName: string;
    status: string;
    totalCharge: number;
    paymentMode: string;
    deliverySnapshot: { name: string; city: string };
    createdAt: string;
  }>;
  organization: { name: string; plan: string };
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => (await api.get<DashboardData>('/dashboard')).data,
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  const kpis = [
    {
      label: 'Total Orders',
      value: data.kpis.totalOrders,
      sub: `${data.kpis.readyToShip} ready to ship`,
      icon: Package,
      accent: 'bg-brand-50 text-brand-600',
      href: '/dashboard/orders',
    },
    {
      label: 'In Transit',
      value: data.kpis.inTransit,
      sub: `${data.kpis.totalShipments} total AWBs`,
      icon: Truck,
      accent: 'bg-sky-50 text-sky-600',
      href: '/dashboard/shipments',
    },
    {
      label: 'Delivered Rate',
      value: `${data.kpis.deliverySuccessRate}%`,
      sub: `${data.kpis.delivered} delivered`,
      icon: CheckCircle2,
      accent: 'bg-emerald-50 text-emerald-600',
      href: '/dashboard/shipments',
    },
    {
      label: 'Action Required',
      value: data.kpis.openNdr,
      sub: `Open NDR • ${data.kpis.rto} RTO`,
      icon: AlertTriangle,
      accent: 'bg-orange-50 text-orange-600',
      href: '/dashboard/ndr',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-brand-950 via-brand-800 to-brand-600 p-6 text-white shadow-card sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-cyanbrand-400">
            Seller Control Tower
          </p>
          <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">{data.organization.name}</h2>
          <p className="mt-1 text-xs text-brand-100 sm:text-sm">
            Wallet: <strong>{formatCurrency(data.kpis.walletBalance)}</strong> • Active COD Pipeline:{' '}
            <strong>{formatCurrency(data.kpis.pendingCod)}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/dashboard/rates"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur transition hover:bg-white/20"
          >
            Rate Calculator
          </Link>
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-brand-900 shadow transition hover:bg-brand-50"
          >
            New Order <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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
              <p className="mt-2 text-2xl font-extrabold text-brand-950 sm:text-3xl">
                {card.value}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">{card.sub}</p>
            </Link>
          );
        })}
      </div>

      {/* Chart + Quick Summary */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="surface-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-brand-950">7-Day Shipment Volume</h3>
              <p className="text-xs text-slate-500">Live booked AWBs across all couriers</p>
            </div>
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              Cached by Redis
            </span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trend}>
                <defs>
                  <linearGradient id="sxBlue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#006ec2" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#006ec2" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #bae0fd',
                    boxShadow: '0 10px 25px rgba(11,46,92,0.1)',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="shipments"
                  stroke="#006ec2"
                  strokeWidth={2.5}
                  fill="url(#sxBlue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card flex flex-col justify-between p-5">
          <div>
            <h3 className="text-base font-bold text-brand-950">Wallet &amp; Cashflow</h3>
            <p className="text-xs text-slate-500">Immutable ledger-backed balance</p>
            <div className="mt-5 rounded-2xl bg-brand-50 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-brand-700">
                <Wallet className="h-4 w-4" /> Available Balance
              </div>
              <p className="mt-1 text-3xl font-extrabold text-brand-950">
                {formatCurrency(data.kpis.walletBalance)}
              </p>
            </div>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Active COD Value</span>
                <span className="font-bold text-brand-900">
                  {formatCurrency(data.kpis.pendingCod)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Open NDR Cases</span>
                <span className="font-bold text-orange-600">{data.kpis.openNdr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ready to Ship Orders</span>
                <span className="font-bold text-brand-700">{data.kpis.readyToShip}</span>
              </div>
            </div>
          </div>
          <Link href="/dashboard/wallet" className="btn-primary mt-6 w-full justify-center">
            Recharge Wallet
          </Link>
        </div>
      </div>

      {/* Recent Shipments */}
      <div className="surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-base font-bold text-brand-950">Recent Shipments</h3>
          <Link
            href="/dashboard/shipments"
            className="text-xs font-bold text-brand-600 hover:text-brand-800"
          >
            View All →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-brand-50/60 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">AWB / Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Courier</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Charge</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.recentShipments.map((s) => (
                <tr key={s._id} className="hover:bg-brand-50/30">
                  <td className="px-5 py-3.5">
                    <Link
                      href={`/track?awb=${s.awb}`}
                      className="font-mono text-xs font-bold text-brand-700 hover:underline"
                    >
                      {s.awb}
                    </Link>
                    <p className="text-xs text-slate-500">{s.orderNumber}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-900">{s.deliverySnapshot.name}</p>
                    <p className="text-xs text-slate-500">{s.deliverySnapshot.city}</p>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">{s.serviceName}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-brand-950">
                    {formatCurrency(s.totalCharge)}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-500">{formatDate(s.createdAt)}</td>
                </tr>
              ))}
              {data.recentShipments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    No shipments yet. Create your first order to book an AWB!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
