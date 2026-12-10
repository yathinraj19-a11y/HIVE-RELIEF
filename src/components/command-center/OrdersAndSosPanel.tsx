'use client';

import React from 'react';
import { AlertTriangle, Boxes, Truck } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { DecisionExplanation, ReliefOrder, RestockOrder, SOSRequest, Vehicle } from '@/types/swarm';

function urgencyMarker(score: number): string {
  if (score >= 75) return `▲ CRITICAL (${score})`;
  if (score >= 55) return `◆ ELEVATED (${score})`;
  return `● STANDARD (${score})`;
}

interface OrdersAndSosPanelProps {
  orders: ReliefOrder[];
  totalOrdersCount: number;
  topPendingSos: SOSRequest[];
  activeFleet: Vehicle[];
  restockOrders: RestockOrder[];
  mobileTab: 'map' | 'agents' | 'orders' | 'fleet';
  onExplain: (exp: DecisionExplanation) => void;
  onApprove: (orderId: string) => void;
  onReject: (orderId: string) => void;
  onDispatchSos: (sosId: string) => void;
}

/**
 * Right-hand operations column showing active relief orders, prioritized SOS queue,
 * en-route vehicles, and automated restock alerts.
 */
export function OrdersAndSosPanel({
  orders,
  totalOrdersCount,
  topPendingSos,
  activeFleet,
  restockOrders,
  mobileTab,
  onExplain,
  onApprove,
  onReject,
  onDispatchSos,
}: OrdersAndSosPanelProps) {
  return (
    <section
      aria-label="Orders, Fleet, and Inventory Alerts"
      className={`lg:col-span-3 flex flex-col gap-3 ${
        mobileTab === 'orders' || mobileTab === 'fleet' ? 'flex' : 'hidden lg:flex'
      }`}
    >
      <Card className={`p-3 space-y-2.5 ${mobileTab === 'fleet' ? 'hidden lg:block' : 'block'}`}>
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-rose-500" aria-hidden="true" />
            Active Orders &amp; Priority SOS
          </h2>
          <Badge variant="info">{totalOrdersCount} orders</Badge>
        </div>

        <div className="max-h-[260px] overflow-y-auto space-y-2 pr-1">
          {orders.map((o) => (
            <div
              key={o.id}
              className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5 text-xs bg-slate-50/70 dark:bg-slate-900/60 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold font-mono-code">
                  {o.id} • {o.vehicleCallsign}
                </span>
                <Badge
                  variant={
                    o.status === 'delivered'
                      ? 'success'
                      : o.status === 'pending_approval'
                        ? 'warning'
                        : o.status === 'cancelled'
                          ? 'critical'
                          : 'info'
                  }
                  className="text-[10px]"
                >
                  {o.status.replace('_', ' ')}
                </Badge>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {o.fromFacilityName} → {o.toLabel} • ETA {o.route.durationMin}m (Risk{' '}
                {o.riskScore.toFixed(2)})
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onExplain(o.explanation)}
                  className="text-[11px] font-semibold text-pink-500 hover:underline cursor-pointer"
                >
                  Explain this
                </button>
                {o.status === 'pending_approval' && (
                  <>
                    <button
                      type="button"
                      onClick={() => onApprove(o.id)}
                      className="ml-auto px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-200 font-semibold text-[11px] cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onReject(o.id)}
                      className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-700 dark:text-rose-200 font-semibold text-[11px] cursor-pointer"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}

          {topPendingSos.map((sos) => (
            <div
              key={sos.id}
              className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-2 text-xs flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-bold truncate">
                  {sos.id} ({sos.category}) • {urgencyMarker(sos.urgencyScore)}
                </div>
                <div className="text-[11px] text-slate-500 truncate">
                  {sos.citizenName} • {sos.peopleCount} ppl ({sos.vulnerableCount} vuln.)
                </div>
              </div>
              <Button
                size="sm"
                variant="primary"
                onClick={() => onDispatchSos(sos.id)}
                className="shrink-0"
              >
                Dispatch
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <Card className={`p-3 space-y-2.5 flex-1 ${mobileTab === 'orders' ? 'hidden lg:block' : 'block'}`}>
        <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
          <Truck className="w-4 h-4 text-sky-500" aria-hidden="true" />
          Active Fleet &amp; Inventory Alerts
        </h2>

        <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
          {activeFleet.length === 0 ? (
            <p className="text-xs text-slate-500">All dispatched units awaiting next cycle.</p>
          ) : (
            activeFleet.map((v) => (
              <div
                key={v.id}
                className="rounded-lg border border-slate-200/80 dark:border-slate-800 px-2.5 py-1.5 text-xs flex items-center justify-between"
              >
                <div>
                  <span className="font-bold">{v.callsign}</span>{' '}
                  <span className="text-slate-600 dark:text-slate-300">({v.type})</span>
                </div>
                <div className="font-mono-code text-[11px]">
                  ETA {v.etaMinutes}m • {Math.round(v.fuelPct)}% fuel
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
          <div className="text-xs font-bold flex items-center gap-1.5 text-amber-500">
            <Boxes className="w-3.5 h-3.5" aria-hidden="true" />
            Auto-Restock Alerts ({restockOrders.length})
          </div>
          <div className="max-h-[110px] overflow-y-auto space-y-1 pr-1">
            {restockOrders.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="rounded-md bg-amber-500/10 border border-amber-500/30 px-2 py-1 text-[11px]"
              >
                <strong>{r.facilityName}</strong>: +{r.quantity} {r.supplyType} ({r.reason})
              </div>
            ))}
          </div>
        </div>
      </Card>
    </section>
  );
}

