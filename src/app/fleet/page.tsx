'use client';

import { FleetTelemetryCard } from '@/components/fleet/FleetTelemetryCard';
import { Badge } from '@/components/ui/primitives';
import { useFleetManagement } from '@/hooks/useFleetManagement';
import type { VehicleType } from '@/types/swarm';

const VEHICLE_FILTERS: ReadonlyArray<'all' | VehicleType> = [
  'all',
  'truck',
  'van',
  'boat',
  'drone',
];

/**
 * Multi-modal Fleet Telemetry page with route playback and Field Driver check-ins.
 */
export default function FleetPage() {
  const fleet = useFleetManagement();

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="info">Fleet Tracker Agent</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Multi-Modal Emergency Fleet ({fleet.vehiclesCount} Units)
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {VEHICLE_FILTERS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => fleet.setTypeFilter(t)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                fleet.typeFilter === t
                  ? 'hive-gradient-bg text-white'
                  : 'bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <FleetTelemetryCard
          selected={fleet.selectedVehicle}
          selectedOrder={fleet.selectedOrder}
          playbackIdx={fleet.playbackIdx}
          checkInNote={fleet.checkInNote}
          checkInError={fleet.checkInError}
          onPlaybackChange={fleet.setPlaybackIdx}
          onCheckInNoteChange={fleet.setCheckInNote}
          onSubmitCheckIn={fleet.submitCheckIn}
          onMarkRefueled={fleet.markRefueled}
        />

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {fleet.filteredVehicles.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => fleet.selectVehicle(v.id, v.routeIndex)}
              className={`text-left rounded-xl glass-panel p-3.5 border transition-all cursor-pointer ${
                fleet.selectedVehicle.id === v.id
                  ? 'border-pink-500 ring-2 ring-pink-500/20'
                  : 'hover:border-slate-400 dark:hover:border-slate-600'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-sm">
                  {v.callsign}{' '}
                  <span className="text-xs font-normal uppercase text-slate-500">({v.type})</span>
                </span>
                <Badge
                  variant={
                    v.status === 'en_route' ? 'warning' : v.status === 'blocked' ? 'critical' : 'success'
                  }
                >
                  {v.status.replace('_', ' ')}
                </Badge>
              </div>
              <div className="text-xs text-slate-500 mt-1">{v.driverName}</div>
              <div className="mt-2.5 flex items-center justify-between text-xs font-mono-code">
                <span>Fuel {Math.round(v.fuelPct)}%</span>
                <span>Cap {v.capacityKg}kg</span>
                <span>{v.etaMinutes ? `ETA ${v.etaMinutes}m` : 'Standby'}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${v.fuelPct < 35 ? 'bg-rose-500' : 'hive-gradient-bg'}`}
                  style={{ width: `${Math.min(100, v.fuelPct)}%` }}
                />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
