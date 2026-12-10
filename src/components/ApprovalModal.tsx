'use client';

import { AlertTriangle, Check, ShieldAlert, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui/primitives';
import { useSwarmStore } from '@/store/useSwarmStore';

/**
 * Human-in-the-Loop modal prompting the Commander to approve or reject high-risk dispatches.
 */
export function ApprovalModal() {
  const orders = useSwarmStore((s) => s.orders);
  const approveOrder = useSwarmStore((s) => s.approveOrder);
  const rejectOrder = useSwarmStore((s) => s.rejectOrder);
  const openExplanation = useSwarmStore((s) => s.openExplanation);

  const pending = orders.find((o) => o.status === 'pending_approval');
  if (!pending) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-md rounded-2xl glass-panel border-2 border-amber-500/60 shadow-2xl p-4"
      role="alertdialog"
      aria-label="Human-in-the-Loop Dispatch Approval"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <Badge variant="warning">Human-in-the-Loop Gate</Badge>
            <h3 className="font-display font-bold text-sm mt-1">
              Approve High-Risk Dispatch {pending.id}?
            </h3>
          </div>
        </div>
      </div>

      <p className="text-xs text-slate-600 dark:text-slate-300 mt-2.5 leading-relaxed">
        <strong>{pending.vehicleCallsign}</strong> from {pending.fromFacilityName} →{' '}
        <strong>{pending.toLabel}</strong> ({pending.route.durationMin} min ETA, Risk{' '}
        <span className="font-mono-code font-bold text-amber-500">{pending.riskScore.toFixed(2)}</span>).
      </p>

      {pending.approvalReason && (
        <div className="mt-2 rounded-lg bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5 text-[11px] flex items-center gap-1.5 text-amber-800 dark:text-amber-300">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          {pending.approvalReason}
        </div>
      )}

      <div className="flex items-center gap-2 mt-3.5">
        <Button
          size="sm"
          variant="primary"
          onClick={() => approveOrder(pending.id)}
          className="flex-1"
        >
          <Check className="w-3.5 h-3.5" /> Approve Dispatch
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => openExplanation(pending.explanation)}
        >
          Explain
        </Button>
        <Button
          size="sm"
          variant="danger"
          onClick={() => rejectOrder(pending.id)}
          aria-label="Reject dispatch"
        >
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>
    </div>
  );
}

