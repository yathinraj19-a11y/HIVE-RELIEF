'use client';

import { CheckCircle2, Fuel, Navigation, Phone, Truck, UserCheck } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import type { ReliefOrder, Vehicle } from '@/types/swarm';

interface FleetTelemetryCardProps {
  selected: Vehicle;
  selectedOrder: ReliefOrder | undefined;
  playbackIdx: number;
  checkInNote: string;
  checkInError: string | null;
  onPlaybackChange: (idx: number) => void;
  onCheckInNoteChange: (note: string) => void;
  onSubmitCheckIn: () => void;
  onMarkRefueled: () => void;
}

/**
 * Displays selected vehicle telemetry, route playback scrubber, and Field Driver check-in form.
 */
export function FleetTelemetryCard({
  selected,
  selectedOrder,
  playbackIdx,
  checkInNote,
  checkInError,
  onPlaybackChange,
  onCheckInNoteChange,
  onSubmitCheckIn,
  onMarkRefueled,
}: FleetTelemetryCardProps) {
  const statusVariant =
    selected.status === 'en_route' ? 'warning' : selected.status === 'blocked' ? 'critical' : 'success';

  return (
    <Card className="lg:col-span-5 p-5 space-y-4 h-fit">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs text-slate-500 uppercase font-bold">Selected Unit</span>
          <h2 className="font-display text-2xl font-bold flex items-center gap-2">
            <Truck className="w-5 h-5 text-pink-500" aria-hidden="true" />
            {selected.callsign}
          </h2>
        </div>
        <Badge variant={statusVariant}>{selected.status.replace('_', ' ')}</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-slate-100 dark:bg-slate-900 p-3">
          <div className="text-slate-500">Driver</div>
          <div className="font-bold mt-0.5">{selected.driverName}</div>
          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
            <Phone className="w-3 h-3" aria-hidden="true" /> {selected.driverPhone}
          </div>
        </div>
        <div className="rounded-xl bg-slate-100 dark:bg-slate-900 p-3">
          <div className="text-slate-500">Fuel &amp; Capacity</div>
          <div className="font-bold mt-0.5 flex items-center gap-1">
            <Fuel className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            {Math.round(selected.fuelPct)}% • {selected.capacityKg} kg
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">Speed: {selected.speedKmh} km/h</div>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="flex items-center gap-1.5">
            <Navigation className="w-3.5 h-3.5 text-pink-500" aria-hidden="true" /> Route Playback
          </span>
          <span className="font-mono-code">
            {selected.routeWaypoints.length > 0
              ? `${Math.min(playbackIdx + 1, selected.routeWaypoints.length)} / ${selected.routeWaypoints.length} waypoints`
              : 'Stationed at Hub'}
          </span>
        </div>
        {selected.routeWaypoints.length > 1 ? (
          <>
            <input
              type="range"
              min={0}
              max={selected.routeWaypoints.length - 1}
              value={Math.min(playbackIdx, selected.routeWaypoints.length - 1)}
              onChange={(e) => onPlaybackChange(Number(e.target.value))}
              aria-label="Route playback scrubber"
              className="w-full accent-pink-500"
            />
            <div className="text-[11px] font-mono-code text-slate-500">
              Waypoint Coord:{' '}
              {selected.routeWaypoints[Math.min(playbackIdx, selected.routeWaypoints.length - 1)]?.join(', ')}
              {selectedOrder && ` • Order ${selectedOrder.id}`}
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-500">
            Unit currently on standby at GPS ({selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}).
          </p>
        )}
      </div>

      <div className="rounded-xl border border-pink-500/30 bg-pink-500/5 p-3.5 space-y-2.5">
        <div className="text-xs font-bold flex items-center gap-1.5">
          <UserCheck className="w-4 h-4 text-pink-500" aria-hidden="true" />
          Field Driver Telemetry Check-In
        </div>
        <input
          value={checkInNote}
          onChange={(e) => onCheckInNoteChange(e.target.value)}
          aria-label="Driver road condition note"
          placeholder="Road condition note (e.g. 'Bridge clear, proceeding')"
          className="w-full min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-xs"
        />
        {checkInError && (
          <p role="alert" className="text-[11px] text-rose-500">
            {checkInError}
          </p>
        )}
        <div className="flex gap-2">
          <Button size="sm" variant="primary" className="flex-1" onClick={onSubmitCheckIn}>
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Submit Check-In
          </Button>
          <Button size="sm" variant="outline" onClick={onMarkRefueled}>
            Mark Refueled
          </Button>
        </div>
      </div>
    </Card>
  );
}

