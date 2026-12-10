import type { SwarmAgent } from '@/lib/agents/clock';
import { formatSimulationTime } from '@/lib/agents/clock';
import { LOW_FUEL_ALERT_PCT } from '@/lib/constants';
import type { AgentState, SwarmDebateMessage, Vehicle } from '@/types/swarm';

/**
 * Fleet Tracker Agent: monitors readiness, active missions, and low-fuel warnings
 * across all 32 trucks, vans, boats, and drones.
 */
export const fleetTracker: SwarmAgent<
  { tick: number; vehicles: Vehicle[]; prev: AgentState },
  { state: AgentState; message?: SwarmDebateMessage }
> = {
  id: 'fleet',
  name: 'Fleet Tracker Agent',
  run: ({ tick, vehicles, prev }) => {
    const available = vehicles.filter((v) => v.operational && v.status === 'available').length;
    const enRoute = vehicles.filter((v) => v.status === 'en_route' || v.status === 'delivering').length;
    const lowFuel = vehicles.filter((v) => v.fuelPct < LOW_FUEL_ALERT_PCT);

    const state: AgentState = {
      ...prev,
      status: enRoute > 0 ? 'Sensing' : 'Idle',
      lastRunTick: tick,
      cycleCount: prev.cycleCount + 1,
      summary: `${available} ready • ${enRoute} active missions • ${lowFuel.length} low fuel`,
      metrics: { available, enRoute, lowFuel: lowFuel.length },
      recentOutput:
        lowFuel.length > 0
          ? `${lowFuel[0].callsign} fuel at ${Math.round(lowFuel[0].fuelPct)}% — prioritizing higher-reserve units.`
          : `${available} multi-modal units staged for dispatch.`,
    };

    const message: SwarmDebateMessage | undefined =
      tick % 5 === 2 && lowFuel.length > 0
        ? {
            id: `msg-f-${tick}`,
            tick,
            timestamp: formatSimulationTime(tick),
            fromAgent: 'fleet',
            toAgent: 'orchestrator',
            severity: 'warning',
            category: 'dispatch',
            message: `Fleet Tracker → Orchestrator: ${lowFuel[0].callsign} fuel down to ${Math.round(lowFuel[0].fuelPct)}%. Excluding from long-haul routes until refueled.`,
          }
        : undefined;

    return { state, message };
  },
};

