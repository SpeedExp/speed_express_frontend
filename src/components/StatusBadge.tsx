import React from 'react';
import { cn, formatStatusLabel } from '@/lib/utils';

const STATUS_STYLES: Record<string, string> = {
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  in_transit: 'bg-brand-50 text-brand-700 border-brand-200',
  out_for_delivery: 'bg-sky-50 text-sky-700 border-sky-200',
  picked_up: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  booked: 'bg-blue-50 text-blue-700 border-blue-200',
  pickup_scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  ready_to_ship: 'bg-slate-100 text-slate-700 border-slate-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  open: 'bg-amber-50 text-amber-700 border-amber-200',
  reattempt_requested: 'bg-amber-50 text-amber-700 border-amber-200',
  ndr: 'bg-orange-50 text-orange-700 border-orange-200',
  rto_initiated: 'bg-rose-50 text-rose-700 border-rose-200',
  rto_requested: 'bg-rose-50 text-rose-700 border-rose-200',
  rto_delivered: 'bg-rose-100 text-rose-800 border-rose-300',
  cancelled: 'bg-slate-100 text-slate-500 border-slate-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
  prepaid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cod: 'bg-brand-50 text-brand-700 border-brand-200',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style =
    STATUS_STYLES[status.toLowerCase()] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        style,
        className,
      )}
    >
      {formatStatusLabel(status)}
    </span>
  );
}
