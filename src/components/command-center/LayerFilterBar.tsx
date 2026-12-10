'use client';

import { Layers, Map as MapIcon, Table2 } from 'lucide-react';
import { Badge } from '@/components/ui/primitives';
import type { MapLayerVisibility, SwarmMetrics } from '@/types/swarm';

const LAYER_LABELS: Array<{ key: keyof MapLayerVisibility; label: string }> = [
  { key: 'hazards', label: 'Hazards' },
  { key: 'vehicles', label: 'Fleet' },
  { key: 'depots', label: 'Depots' },
  { key: 'shelters', label: 'Shelters' },
  { key: 'sos', label: 'SOS Pins' },
  { key: 'routes', label: 'Routes' },
  { key: 'blockedRoads', label: 'Blocked' },
];

interface LayerFilterBarProps {
  layers: MapLayerVisibility;
  showMapTable: boolean;
  metrics: SwarmMetrics;
  onToggleLayer: (key: keyof MapLayerVisibility) => void;
  onToggleTable: () => void;
}

/**
 * Map layer filter bar paired with the accessible Table View toggle and live KPI pills.
 */
export function LayerFilterBar({
  layers,
  showMapTable,
  metrics,
  onToggleLayer,
  onToggleTable,
}: LayerFilterBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1 mr-1">
          <Layers className="w-3.5 h-3.5" aria-hidden="true" /> Layers:
        </span>
        {LAYER_LABELS.map((l) => (
          <button
            key={l.key}
            type="button"
            aria-pressed={layers[l.key]}
            onClick={() => onToggleLayer(l.key)}
            className={`min-h-[34px] px-2.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
              layers[l.key]
                ? 'bg-pink-500/15 border-pink-500/40 text-pink-600 dark:text-pink-300'
                : 'border-slate-300 dark:border-slate-700 text-slate-500'
            }`}
          >
            {l.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={showMapTable}
          onClick={onToggleTable}
          className={`min-h-[34px] px-2.5 rounded-full text-xs font-semibold border cursor-pointer inline-flex items-center gap-1 ${
            showMapTable
              ? 'hive-gradient-bg text-white border-transparent'
              : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
          }`}
        >
          {showMapTable ? (
            <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          {showMapTable ? 'Show Map' : 'Table View'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <Badge variant="success">✓ Resilience {metrics.resilienceScore}/100</Badge>
        <Badge variant="info">
          ● ETA {metrics.avgResponseTimeMin}m (vs {metrics.baselineResponseTimeMin}m)
        </Badge>
        <Badge variant="warning">◆ Reroutes: {metrics.routesReplanned}</Badge>
        <Badge variant="critical">▲ Waiting SOS: {metrics.pendingSosCount}</Badge>
      </div>
    </div>
  );
}

