'use client';

import React from 'react';
import { Badge, Card } from '@/components/ui/primitives';
import { HazardPolygon, SOSRequest, Vehicle } from '@/types/swarm';

interface MapAccessibleTableProps {
  hazards: HazardPolygon[];
  sosRequests: SOSRequest[];
  vehicles: Vehicle[];
  tick: number;
}

function urgencyBadge(score: number) {
  if (score >= 75) return { variant: 'critical' as const, label: `▲ CRITICAL (${score})` };
  if (score >= 55) return { variant: 'warning' as const, label: `◆ ELEVATED (${score})` };
  return { variant: 'info' as const, label: `● STANDARD (${score})` };
}

/**
 * Accessible semantic text & table alternative to the interactive Leaflet map,
 * listing active hazards, live SOS requests, and en-route vehicles with non-color markers.
 */
export function MapAccessibleTable({
  hazards,
  sosRequests,
  vehicles,
  tick,
}: MapAccessibleTableProps) {
  const activeHazards = hazards.filter((h) => h.active);
  const activeSos = sosRequests
    .filter((s) => s.createdTick <= tick && s.status !== 'fulfilled')
    .sort((a, b) => b.urgencyScore - a.urgencyScore)
    .slice(0, 12);
  const enRoute = vehicles.filter((v) => v.status === 'en_route');

  return (
    <Card
      tabIndex={0}
      role="region"
      aria-label="Accessible Sector Telemetry Table"
      className="p-4 space-y-5 overflow-y-auto max-h-[600px]"
    >
      <div>
        <h2 className="font-display font-bold text-sm">
          Accessible Sector Telemetry Table (Map Alternative)
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Tabular view of active hazard polygons, priority SOS beacons, and dispatched vehicles.
        </p>
      </div>

      {/* Hazards Table */}
      <div className="overflow-x-auto">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
          Active Hazards ({activeHazards.length})
        </h3>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <th className="py-2 pr-3">Hazard</th>
              <th className="py-2 px-2">Type</th>
              <th className="py-2 px-2">Severity</th>
              <th className="py-2 px-2">Radius</th>
              <th className="py-2 px-2">Coordinates</th>
            </tr>
          </thead>
          <tbody>
            {activeHazards.map((h) => (
              <tr key={h.id} className="border-b border-slate-200/60 dark:border-slate-800/60">
                <td className="py-2 pr-3 font-semibold">{h.name}</td>
                <td className="py-2 px-2 uppercase">{h.type}</td>
                <td className="py-2 px-2 font-mono-code">{Math.round(h.severity * 100)}%</td>
                <td className="py-2 px-2 font-mono-code">{h.radiusKm.toFixed(2)} km</td>
                <td className="py-2 px-2 font-mono-code">
                  {h.center[0].toFixed(3)}, {h.center[1].toFixed(3)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* SOS Queue Table */}
      <div className="overflow-x-auto">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
          Active SOS Signals (Top {activeSos.length})
        </h3>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <th className="py-2 pr-3">ID / Reporter</th>
              <th className="py-2 px-2">Category</th>
              <th className="py-2 px-2">People</th>
              <th className="py-2 px-2">Urgency Tier</th>
              <th className="py-2 px-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {activeSos.map((s) => {
              const badge = urgencyBadge(s.urgencyScore);
              return (
                <tr key={s.id} className="border-b border-slate-200/60 dark:border-slate-800/60">
                  <td className="py-2 pr-3 font-semibold">
                    {s.id} • {s.citizenName}
                  </td>
                  <td className="py-2 px-2 uppercase">{s.category}</td>
                  <td className="py-2 px-2 font-mono-code">{s.peopleCount}</td>
                  <td className="py-2 px-2">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </td>
                  <td className="py-2 px-2 capitalize">{s.status.replace('_', ' ')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Dispatched Fleet Table */}
      <div className="overflow-x-auto">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
          Dispatched Vehicles ({enRoute.length})
        </h3>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <th className="py-2 pr-3">Callsign</th>
              <th className="py-2 px-2">Modality</th>
              <th className="py-2 px-2">Driver</th>
              <th className="py-2 px-2">Fuel</th>
              <th className="py-2 px-2">ETA</th>
            </tr>
          </thead>
          <tbody>
            {enRoute.map((v) => (
              <tr key={v.id} className="border-b border-slate-200/60 dark:border-slate-800/60">
                <td className="py-2 pr-3 font-bold">{v.callsign}</td>
                <td className="py-2 px-2 uppercase">{v.type}</td>
                <td className="py-2 px-2">{v.driverName}</td>
                <td className="py-2 px-2 font-mono-code">{Math.round(v.fuelPct)}%</td>
                <td className="py-2 px-2 font-mono-code">{v.etaMinutes} min</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

