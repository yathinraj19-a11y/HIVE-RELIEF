'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Clock, PackageCheck, RefreshCw } from 'lucide-react';
import { InventoryHeatmapTable } from '@/components/inventory/InventoryHeatmapTable';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { computeInventorySummary, filterFacilitiesByKind } from '@/lib/inventoryAnalytics';
import { useSwarmStore } from '@/store/useSwarmStore';
import type { FacilityKind } from '@/types/swarm';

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
    () => filterFacilitiesByKind(facilities, kindFilter),
    [facilities, kindFilter]
  );

  const { criticalAlertsCount, expiryAlertsCount } = useMemo(
    () => computeInventorySummary(facilities),
    [facilities]
  );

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
          <RefreshCw className="w-4 h-4" aria-hidden="true" /> Re-Audit Stock Runway
        </Button>
      </div>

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

      <InventoryHeatmapTable
        facilities={filtered}
        kindFilter={kindFilter}
        onFilterChange={setKindFilter}
      />

      <Card className="p-4 space-y-3">
        <h2 className="font-display font-bold text-base flex items-center gap-2">
          <PackageCheck className="w-4 h-4 text-emerald-500" aria-hidden="true" />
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
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  {r.reason}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="text-xs text-slate-500 flex items-center gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
          Inventory Scout Agent automatically triggers replenishment when shelter/hospital reserves fall below 36 hours.
        </div>
      </Card>
    </div>
  );
}
