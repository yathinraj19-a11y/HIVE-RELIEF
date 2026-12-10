'use client';

import { Boxes } from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { calculateRunwayHours } from '@/lib/inventoryAnalytics';
import { SUPPLY_KEYS } from '@/lib/parsers';
import type { Facility, FacilityKind } from '@/types/swarm';

interface InventoryHeatmapTableProps {
  facilities: Facility[];
  kindFilter: 'all' | FacilityKind;
  onFilterChange: (kind: 'all' | FacilityKind) => void;
}

const FACILITY_FILTERS: ReadonlyArray<'all' | FacilityKind> = [
  'all',
  'depot',
  'warehouse',
  'hospital',
  'shelter',
];

function runwayCellStyle(hours: number): string {
  if (hours < 24) return 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border-rose-500/40';
  if (hours < 48) return 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40';
  return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
}

/**
 * Color-coded facility commodity depletion runway heatmap table.
 */
export function InventoryHeatmapTable({
  facilities,
  kindFilter,
  onFilterChange,
}: InventoryHeatmapTableProps) {
  return (
    <Card className="p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-bold text-base flex items-center gap-2">
          <Boxes className="w-4 h-4 text-pink-500" aria-hidden="true" />
          Depletion Runway Heatmap (Hours Remaining)
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {FACILITY_FILTERS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => onFilterChange(k)}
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
              {SUPPLY_KEYS.map((s) => (
                <th key={s} className="py-2 px-2 uppercase">
                  {s.replace('_', ' ')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {facilities.map((fac) => (
              <tr key={fac.id} className="border-b border-slate-200/60 dark:border-slate-800/60">
                <td className="py-2.5 pr-3 font-semibold">{fac.name}</td>
                <td className="py-2.5 px-2 capitalize text-slate-500">{fac.kind}</td>
                {SUPPLY_KEYS.map((sup) => {
                  const hrs = calculateRunwayHours(fac.stock[sup], fac.dailyBurn[sup]);
                  const exp = fac.expiryRiskDays[sup] <= 7;
                  return (
                    <td key={sup} className="py-1.5 px-1.5">
                      <div className={`rounded-md border px-2 py-1 font-mono-code ${runwayCellStyle(hrs)}`}>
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
  );
}

