'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Fuel, Navigation, Phone, Truck, UserCheck } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { driverCheckInSchema } from '@/lib/validation';
import { useSwarmStore } from '@/store/useSwarmStore';
import { VehicleType } from '@/types/swarm';

/**
 * Multi-modal Fleet Telemetry page with route playback and Field Driver check-ins.
 */
export default function FleetPage() {
  const [typeFilter, setTypeFilter] = useState<'all' | VehicleType>('all');
  const [selectedId, setSelectedId] = useState<string>('veh-1');
  const [checkInNote, setCheckInNote] = useState('');
  const [checkInError, setCheckInError] = useState<string | null>(null);
  const [playbackIdx, setPlaybackIdx] = useState(0);

  const vehicles = useSwarmStore((s) => s.vehicles);
  const orders = useSwarmStore((s) => s.orders);
  const driverCheckIn = useSwarmStore((s) => s.driverCheckIn);

  const filtered = useMemo(
    () => (typeFilter === 'all' ? vehicles : vehicles.filter((v) => v.type === typeFilter)),
    [typeFilter, vehicles]
  );

  const selected = vehicles.find((v) => v.id === selectedId) ?? vehicles[0];
  const selectedOrder = orders.find((o) => o.id === selected?.assignedOrderId);

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="info">Fleet Tracker Agent</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Multi-Modal Emergency Fleet ({vehicles.length} Units)
          </h1>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'truck', 'van', 'boat', 'drone'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTypeFilter(t)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                typeFilter === t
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
        {/* Selected Unit Telemetry + Driver Check-In + Route Playback */}
        <Card className="lg:col-span-5 p-5 space-y-4 h-fit">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 uppercase font-bold">Selected Unit</span>
              <h2 className="font-display text-2xl font-bold flex items-center gap-2">
                <Truck className="w-5 h-5 text-pink-500" />
                {selected.callsign}
              </h2>
            </div>
            <Badge
              variant={
                selected.status === 'en_route'
                  ? 'warning'
                  : selected.status === 'blocked'
                    ? 'critical'
                    : 'success'
              }
            >
              {selected.status.replace('_', ' ')}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-100 dark:bg-slate-900 p-3">
              <div className="text-slate-500">Driver</div>
              <div className="font-bold mt-0.5">{selected.driverName}</div>
              <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3" /> {selected.driverPhone}
              </div>
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-slate-900 p-3">
              <div className="text-slate-500">Fuel &amp; Capacity</div>
              <div className="font-bold mt-0.5 flex items-center gap-1">
                <Fuel className="w-3.5 h-3.5 text-amber-500" />
                {Math.round(selected.fuelPct)}% • {selected.capacityKg} kg
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Speed: {selected.speedKmh} km/h
              </div>
            </div>
          </div>

          {/* Route Playback */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-pink-500" /> Route Playback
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
                  onChange={(e) => setPlaybackIdx(Number(e.target.value))}
                  aria-label="Route playback scrubber"
                  className="w-full accent-pink-500"
                />
                <div className="text-[11px] font-mono-code text-slate-500">
                  Waypoint Coord:{' '}
                  {selected.routeWaypoints[
                    Math.min(playbackIdx, selected.routeWaypoints.length - 1)
                  ]?.join(', ')}
                  {selectedOrder && ` • Order ${selectedOrder.id}`}
                </div>
              </>
            ) : (
              <p className="text-xs text-slate-500">
                Unit currently on standby at GPS ({selected.lat.toFixed(4)}, {selected.lng.toFixed(4)}).
              </p>
            )}
          </div>

          {/* Field Driver Check-In */}
          <div className="rounded-xl border border-pink-500/30 bg-pink-500/5 p-3.5 space-y-2.5">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-pink-500" />
              Field Driver Telemetry Check-In
            </div>
            <input
              value={checkInNote}
              onChange={(e) => setCheckInNote(e.target.value)}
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
              <Button
                size="sm"
                variant="primary"
                className="flex-1"
                onClick={() => {
                  const parsed = driverCheckInSchema.safeParse({
                    vehicleId: selected.id,
                    fuelPct: Math.min(100, Math.round(selected.fuelPct)),
                    note: checkInNote,
                  });
                  if (!parsed.success) {
                    setCheckInError(parsed.error.issues[0]?.message ?? 'Invalid check-in input');
                    return;
                  }
                  setCheckInError(null);
                  driverCheckIn(parsed.data.vehicleId, parsed.data.fuelPct, parsed.data.note);
                  setCheckInNote('');
                }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Submit Check-In
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => driverCheckIn(selected.id, 100, 'Refueled at forward depot')}
              >
                Mark Refueled
              </Button>
            </div>
          </div>
        </Card>

        {/* Fleet Grid */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => {
                setSelectedId(v.id);
                setPlaybackIdx(v.routeIndex);
              }}
              className={`text-left rounded-xl glass-panel p-3.5 border transition-all cursor-pointer ${
                selected.id === v.id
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
                    v.status === 'en_route'
                      ? 'warning'
                      : v.status === 'blocked'
                        ? 'critical'
                        : 'success'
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
                  className={`h-full rounded-full ${
                    v.fuelPct < 35 ? 'bg-rose-500' : 'hive-gradient-bg'
                  }`}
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

