'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { AlertTriangle, RotateCcw, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { formatDateTime } from '@/lib/utils';

interface NdrItem {
  _id: string;
  awb: string;
  reason: string;
  attempts: number;
  status: string;
  actionNote?: string;
  createdAt: string;
}

export default function NdrPage() {
  const qc = useQueryClient();
  const [pendingAction, setPendingAction] = useState<{ item: NdrItem; action: 'reattempt' | 'rto' } | null>(null);

  const { data: items, isLoading } = useQuery({
    queryKey: ['ndr'],
    queryFn: async () => (await api.get<{ items: NdrItem[] }>('/ndr')).data.items,
  });

  const actionMutation = useMutation({
    mutationFn: async ({ id, action }: { id: string; action: 'reattempt' | 'rto' }) =>
      api.post(`/ndr/${id}/action`, {
        action,
        note: action === 'reattempt' ? 'Customer confirmed reattempt slot' : 'Seller requested RTO',
      }),
    onSuccess: (_res, vars) => {
      toast.success(
        vars.action === 'reattempt' ? 'Reattempt scheduled with courier!' : 'RTO initiated.',
      );
      setPendingAction(null);
      qc.invalidateQueries({ queryKey: ['ndr'] });
      qc.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Action failed'),
  });

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-brand-950">NDR &amp; Returns Desk</h2>
        <p className="text-xs text-slate-500">
          Resolve failed deliveries quickly to maximize delivery success rate and minimize RTO.
        </p>
      </div>

      <div className="grid gap-4">
        {isLoading && <div className="surface-card p-8 text-center text-slate-400">Loading NDR cases…</div>}
        {items?.map((n) => (
          <div key={n._id} className="surface-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-orange-50 p-2.5 text-orange-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/track?awb=${n.awb}`} className="font-mono text-sm font-bold text-brand-700 hover:underline">
                    {n.awb}
                  </Link>
                  <StatusBadge status={n.status} />
                  <span className="text-xs text-slate-500">Attempt #{n.attempts}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{n.reason}</p>
                <p className="mt-0.5 text-xs text-slate-400">Logged {formatDateTime(n.createdAt)}</p>
              </div>
            </div>

            {n.status === 'open' && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPendingAction({ item: n, action: 'reattempt' })}
                  className="btn-primary py-2 text-xs"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Reattempt Delivery
                </button>
                <button
                  type="button"
                  onClick={() => setPendingAction({ item: n, action: 'rto' })}
                  className="btn-secondary border-rose-200 py-2 text-xs text-rose-700 hover:bg-rose-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Initiate RTO
                </button>
              </div>
            )}
          </div>
        ))}
        {!isLoading && (!items || items.length === 0) && (
          <div className="surface-card p-10 text-center text-sm text-slate-500">
            Zero open NDR exceptions. All deliveries are running smoothly!
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.action === 'rto'
            ? `Initiate RTO for ${pendingAction.item.awb}?`
            : `Schedule reattempt for ${pendingAction?.item.awb ?? ''}?`
        }
        description={
          pendingAction?.action === 'rto'
            ? 'The courier will stop further delivery attempts and return this parcel back to your pickup warehouse.'
            : 'The courier partner will attempt delivery again during the next business slot.'
        }
        confirmLabel={pendingAction?.action === 'rto' ? 'Confirm RTO' : 'Schedule Reattempt'}
        variant={pendingAction?.action === 'rto' ? 'danger' : 'primary'}
        loading={actionMutation.isPending}
        onConfirm={() => {
          if (pendingAction) {
            actionMutation.mutate({ id: pendingAction.item._id, action: pendingAction.action });
          }
        }}
        onClose={() => setPendingAction(null)}
      />
    </div>
  );
}
