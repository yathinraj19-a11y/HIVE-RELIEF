'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Boxes, Clock, PackageCheck, RefreshCw } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { useSwarmStore } from '@/store/useSwarmStore';
import { FacilityKind, SupplyType } from '@/types/swarm';

const SUPPLY_TYPES: SupplyType[] = [
  'water',
  'food',
  'medicine',
  'blankets',
  'fuel',
  'medical_kits',
];

function runwayHours(stock: number, dailyBurn: number): number {
  const burnHr = Math.max(0.5, dailyBurn / 24);
  return Math.round(stock / burnHr);
}

/**
 * Supply & Inventory page displaying depletion runway heatmaps and automated restock orders.
 */
export default function InventoryPage() {
  const [kindFilter, setKindFilter] = useState<'all' | FacilityKind>('all');
  const facilities = useSwarmStore((s) => s.facilities);
  const restockOrders = useSwarmStore((s) => s.restockOrders);
  const stepTick = useSwarmStore((s) => s.stepTick);
  const metrics = useSwarmStore((s) => s.metrics);

  const filtered = useMemo(
    () =>
      kindFilter === 'all' ? facilities : facilities.filter((f) => f.kind === kindFilter),
    [facilities, kindFilter]
  );

  const criticalAlertsCount = useMemo(() => {
    let count = 0;
    facilities.forEach((f) => {
      SUPPLY_TYPES.forEach((sup) => {
        if (runwayHours(f.stock[sup], f.dailyBurn[sup]) < 36) count++;
      });
    });
    return count;
  }, [facilities]);

  const expiryAlertsCount = useMemo(() => {
    let count = 0;
    facilities.forEach((f) => {
      SUPPLY_TYPES.forEach((sup) => {
        if (f.expiryRiskDays[sup] <= 7) count++;
      });
    });
    return count;
  }, [facilities]);

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="info">Inventory Scout Agent</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Supply Depots, Hospitals &amp; Shelter Reserves
          </h1>
        </div>
        <Button variant="primary" size="sm" onClick={stepTick}>
          <RefreshCw className="w-4 h-4" /> Re-Audit Stock Runway
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="text-xs text-slate-500 font-semibold">Monitored Facilities</div>
          <div className="font-display text-2xl font-bold mt-1">{facilities.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 font-semibold">Supply Coverage</div>
          <div className="font-display text-2xl font-bold mt-1 text-emerald-500">
            {metrics.supplyCoveragePct}%
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 font-semibold">Shortage Risks (&lt;36h)</div>
          <div className="font-display text-2xl font-bold mt-1 text-rose-500">
            {criticalAlertsCount}
          </div>
        </Card>
        <Card className="p-4">
          <div className="text-xs text-slate-500 font-semibold">Expiry Alerts (&le;7d)</div>
          <div className="font-display text-2xl font-bold mt-1 text-amber-500">
            {expiryAlertsCount}
          </div>
        </Card>
      </div>

      {/* Shortage Heatmap */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-base flex items-center gap-2">
            <Boxes className="w-4 h-4 text-pink-500" />
            Depletion Runway Heatmap (Hours Remaining)
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'depot', 'warehouse', 'hospital', 'shelter'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                  kindFilter === k
                    ? 'hive-gradient-bg text-white'
                    : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2 pr-3">Facility</th>
                <th className="py-2 px-2">Type</th>
                {SUPPLY_TYPES.map((s) => (
                  <th key={s} className="py-2 px-2 uppercase">
                    {s.replace('_', ' ')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((fac) => (
                <tr
                  key={fac.id}
                  className="border-b border-slate-200/60 dark:border-slate-800/60"
                >
                  <td className="py-2.5 pr-3 font-semibold">{fac.name}</td>
                  <td className="py-2.5 px-2 capitalize text-slate-500">{fac.kind}</td>
                  {SUPPLY_TYPES.map((sup) => {
                    const hrs = runwayHours(fac.stock[sup], fac.dailyBurn[sup]);
                    const exp = fac.expiryRiskDays[sup] <= 7;
                    const cellClass =
                      hrs < 24
                        ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border-rose-500/40'
                        : hrs < 48
                          ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
                    return (
                      <td key={sup} className="py-1.5 px-1.5">
                        <div className={`rounded-md border px-2 py-1 font-mono-code ${cellClass}`}>
                          <div className="font-bold">{Math.round(fac.stock[sup])}</div>
                          <div className="text-[10px] flex items-center justify-between">
                            <span>{hrs}h</span>
                            {exp && <span title="Expiry <= 7 days">EXP</span>}
                          </div>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Auto-Generated Restock Orders */}
      <Card className="p-4 space-y-3">
        <h2 className="font-display font-bold text-base flex items-center gap-2">
          <PackageCheck className="w-4 h-4 text-emerald-500" />
          Auto-Generated Restock Orders ({restockOrders.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {restockOrders.length === 0 ? (
            <p className="text-sm text-slate-500">No urgent restock orders queued.</p>
          ) : (
            restockOrders.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50/70 dark:bg-slate-900/50 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">{r.facilityName}</span>
                  <Badge variant={r.urgency === 'high' ? 'critical' : 'warning'}>
                    {r.urgency}
                  </Badge>
                </div>
                <div className="text-xs font-mono-code text-pink-500 font-bold">
                  +{r.quantity} {r.supplyType.replace('_', ' ').toUpperCase()}
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  {r.reason}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          Inventory Scout Agent automatically triggers replenishment when shelter/hospital reserves fall below 36 hours.
        </div>
      </Card>
    </div>
  );
}

