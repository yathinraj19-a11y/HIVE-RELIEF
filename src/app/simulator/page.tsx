'use client';

import { useState } from 'react';
import { FlaskConical, MousePointerClick, RotateCcw, ShieldAlert, Truck, Warehouse } from 'lucide-react';
import { SwarmMap } from '@/components/SwarmMap';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { parseDisasterType } from '@/lib/parsers';
import { useSwarmStore } from '@/store/useSwarmStore';
import type { DisasterType, LatLng } from '@/types/swarm';

/**
 * Interactive What-If Simulator allowing users to drop hazards or disable assets and compare metrics.
 */
export default function WhatIfSimulatorPage() {
  const [hazardType, setHazardType] = useState<DisasterType>('flood');
  const [radiusKm, setRadiusKm] = useState(1.6);

  const scenarioId = useSwarmStore((s) => s.scenarioId);
  const metrics = useSwarmStore((s) => s.metrics);
  const facilities = useSwarmStore((s) => s.facilities);
  const vehicles = useSwarmStore((s) => s.vehicles);
  const debateMessages = useSwarmStore((s) => s.debateMessages);

  const dropWhatIfHazard = useSwarmStore((s) => s.dropWhatIfHazard);
  const toggleFacilityOperational = useSwarmStore((s) => s.toggleFacilityOperational);
  const toggleVehicleOperational = useSwarmStore((s) => s.toggleVehicleOperational);
  const loadScenario = useSwarmStore((s) => s.loadScenario);

  // Capture initial "Before" metrics snapshot for side-by-side comparison
  const [before, setBefore] = useState(() => ({ ...metrics }));

  const handleMapClick = (latlng: LatLng) => {
    dropWhatIfHazard(latlng, hazardType, radiusKm);
  };

  const handleReset = () => {
    loadScenario(scenarioId);
    setTimeout(() => {
      setBefore({ ...useSwarmStore.getState().metrics });
    }, 50);
  };

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="warning">
            <FlaskConical className="w-3 h-3" /> Stress-Test Sandbox
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            What-If Disruption Simulator
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Click anywhere on the map to drop a new hazard zone, or take depots/vehicles offline to watch the swarm adapt.
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={handleReset}>
          <RotateCcw className="w-4 h-4" /> Reset Scenario
        </Button>
      </div>

      {/* Controls + Before/After Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4 p-4 space-y-4">
          <div>
            <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
              <MousePointerClick className="w-4 h-4 text-pink-500" />
              Click Map to Drop Hazard
            </h2>
            <div className="grid grid-cols-2 gap-2 mt-2.5">
              <select
                value={hazardType}
                onChange={(e) => setHazardType(parseDisasterType(e.target.value))}
                aria-label="What-if hazard type"
                className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 text-xs font-semibold"
              >
                <option value="flood" className="bg-slate-900">Flash Flood</option>
                <option value="wildfire" className="bg-slate-900">Wildfire Front</option>
                <option value="cyclone" className="bg-slate-900">Cyclone Squall</option>
                <option value="earthquake" className="bg-slate-900">Seismic Rupture</option>
              </select>
              <select
                value={radiusKm}
                onChange={(e) => setRadiusKm(Number(e.target.value))}
                aria-label="What-if hazard radius"
                className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 text-xs font-semibold"
              >
                <option value={1.0} className="bg-slate-900">Radius 1.0 km</option>
                <option value={1.6} className="bg-slate-900">Radius 1.6 km</option>
                <option value={2.4} className="bg-slate-900">Radius 2.4 km</option>
              </select>
            </div>
          </div>

          {/* Before vs After Metrics */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Before vs After Adaptation
            </div>
            <div className="grid grid-cols-3 text-xs font-mono-code gap-1.5">
              <div className="text-slate-500">Metric</div>
              <div className="text-slate-400">Before</div>
              <div className="text-pink-500 font-bold">After</div>

              <div>Avg ETA</div>
              <div>{before.avgResponseTimeMin}m</div>
              <div className="font-bold">{metrics.avgResponseTimeMin}m</div>

              <div>Reroutes</div>
              <div>{before.routesReplanned}</div>
              <div className="font-bold">{metrics.routesReplanned}</div>

              <div>Coverage</div>
              <div>{before.supplyCoveragePct}%</div>
              <div className="font-bold">{metrics.supplyCoveragePct}%</div>

              <div>Resilience</div>
              <div>{before.resilienceScore}</div>
              <div className="font-bold">{metrics.resilienceScore}</div>
            </div>
          </div>

          {/* Disable Depots */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Warehouse className="w-3.5 h-3.5 text-emerald-500" /> Toggle Supply Depots
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
              {facilities.slice(0, 6).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => toggleFacilityOperational(f.id)}
                  className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs cursor-pointer hover:border-pink-500/40"
                >
                  <span className="truncate">{f.name}</span>
                  <Badge variant={f.operational ? 'success' : 'critical'}>
                    {f.operational ? 'Online' : 'Offline'}
                  </Badge>
                </button>
              ))}
            </div>
          </div>

          {/* Disable Vehicles */}
          <div className="space-y-1.5">
            <div className="text-xs font-bold flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5 text-sky-500" /> Toggle Key Vehicles
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {vehicles.slice(0, 6).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => toggleVehicleOperational(v.id)}
                  className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs cursor-pointer"
                >
                  <span className="font-bold">{v.callsign}</span>
                  <span className={v.operational ? 'text-emerald-500' : 'text-rose-500'}>
                    {v.operational ? 'ON' : 'OFF'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Interactive Map + Live Adaptation Stream */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          <Card className="p-2 min-h-[400px] lg:min-h-[450px]">
            <SwarmMap heightClass="h-[400px] lg:h-[450px]" onMapClick={handleMapClick} />
          </Card>

          <Card className="p-4 space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              Live Swarm Adaptation Log
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {[...debateMessages]
                .reverse()
                .slice(0, 5)
                .map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg bg-slate-100 dark:bg-slate-900/70 px-3 py-2 text-xs"
                  >
                    <span className="font-mono-code text-pink-500 mr-2">T+{m.tick * 2}m</span>
                    {m.message}
                  </div>
                ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

