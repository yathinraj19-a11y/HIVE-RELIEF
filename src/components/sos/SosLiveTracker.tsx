'use client';

import React from 'react';
import { Truck } from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';
import { ReliefOrder, SOSRequest, Vehicle } from '@/types/swarm';

interface SosLiveTrackerProps {
  title: string;
  trackedSos: SOSRequest | undefined;
  assignedVehicle: Vehicle | undefined;
  assignedOrder: ReliefOrder | undefined;
}

function urgencyTierLabel(score: number): string {
  if (score >= 75) return `▲ CRITICAL (${score}/100)`;
  if (score >= 55) return `◆ ELEVATED (${score}/100)`;
  return `● STANDARD (${score}/100)`;
}

/**
 * Displays live dispatch ETA, assigned unit telemetry, and explainable urgency breakdown
 * for a citizen's submitted SOS beacon.
 */
export function SosLiveTracker({
  title,
  trackedSos,
  assignedVehicle,
  assignedOrder,
}: SosLiveTrackerProps) {
  return (
    <Card className="lg:col-span-5 p-4 sm:p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-lg flex items-center gap-2">
          <Truck className="w-5 h-5 text-pink-500" aria-hidden="true" />
          {title}
        </h2>
        {trackedSos && <Badge variant="info">{trackedSos.id}</Badge>}
      </div>

      {trackedSos ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Status</span>
              <Badge
                variant={
                  trackedSos.status === 'fulfilled'
                    ? 'success'
                    : trackedSos.status === 'en_route'
                      ? 'warning'
                      : 'info'
                }
              >
                {trackedSos.status.replace('_', ' ').toUpperCase()}
              </Badge>
            </div>
            <p className="font-display text-xl font-bold">
              {assignedVehicle
                ? `${assignedVehicle.callsign} (${assignedVehicle.type}) is ${
                    assignedVehicle.etaMinutes || assignedOrder?.route.durationMin || 8
                  } min away`
                : 'Swarm Orchestrator assigning nearest safe vehicle...'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Category: <strong>{trackedSos.category.toUpperCase()}</strong> •{' '}
              {trackedSos.peopleCount} people •{' '}
              <span className="font-mono-code font-bold text-pink-500">
                {urgencyTierLabel(trackedSos.urgencyScore)}
              </span>
            </p>
          </div>

          {assignedOrder && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1.5">
              <div className="font-bold">Dispatch Route Telemetry</div>
              <div className="text-slate-500 dark:text-slate-400">
                Origin: {assignedOrder.fromFacilityName}
              </div>
              <div className="text-slate-500 dark:text-slate-400">
                Distance: {assignedOrder.route.distanceKm} km • Corridor Risk:{' '}
                {assignedOrder.riskScore.toFixed(2)}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Swarm Urgency Breakdown
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-slate-100 dark:bg-slate-900 p-2.5">
                People Factor: <strong>{trackedSos.urgencyBreakdown.peopleScore}/25</strong>
              </div>
              <div className="rounded-lg bg-slate-100 dark:bg-slate-900 p-2.5">
                Vulnerability: <strong>{trackedSos.urgencyBreakdown.vulnerabilityScore}/25</strong>
              </div>
              <div className="rounded-lg bg-slate-100 dark:bg-slate-900 p-2.5">
                Medical Need: <strong>{trackedSos.urgencyBreakdown.medicalScore}/35</strong>
              </div>
              <div className="rounded-lg bg-slate-100 dark:bg-slate-900 p-2.5">
                Wait Escalation: <strong>{trackedSos.urgencyBreakdown.waitTimeScore}/15</strong>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-500">Submit an SOS request to track live rescue ETA.</p>
      )}
    </Card>
  );
}

