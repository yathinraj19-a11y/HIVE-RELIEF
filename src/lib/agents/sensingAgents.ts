import { computeUrgencyScore } from '@/data/sosEvents';
import {
  AgentId,
  AgentState,
  Facility,
  HazardPolygon,
  RestockOrder,
  SOSRequest,
  SupplyType,
  SwarmDebateMessage,
  Vehicle,
  WeatherState,
} from '@/types/swarm';

/**
 * Generic contract implemented by every specialized Swarm agent module.
 */
export interface SwarmAgent<TInput, TOutput> {
  id: AgentId;
  name: string;
  run: (input: TInput) => TOutput;
}

/**
 * Formats a simulation tick offset into an operational HH:MM timestamp string.
 * @param tick Discrete simulation tick (2 minutes per tick from 10:00).
 * @returns Formatted 24-hour clock string.
 */
export function formatSimulationTime(tick: number): string {
  const baseMin = 10 * 60 + tick * 2;
  const hh = String(Math.floor(baseMin / 60) % 24).padStart(2, '0');
  const mm = String(baseMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Weather Sentinel Agent: monitors live weather & expanding hazard polygons,
 * projecting T+25 minute corridor threats to Route Safety.
 */
export const weatherSentinel: SwarmAgent<
  { tick: number; weather: WeatherState; hazards: HazardPolygon[]; prev: AgentState },
  { state: AgentState; message?: SwarmDebateMessage }
> = {
  id: 'weather',
  name: 'Weather Sentinel Agent',
  run: ({ tick, weather, hazards, prev }) => {
    const active = hazards.filter((h) => h.active);
    const maxSev = active.reduce((m, h) => Math.max(m, h.severity), 0);
    const fastest = [...active].sort((a, b) => b.growthRateKmPerTick - a.growthRateKmPerTick)[0];

    const state: AgentState = {
      ...prev,
      status: active.length > 0 ? 'Acting' : 'Sensing',
      lastRunTick: tick,
      cycleCount: prev.cycleCount + 1,
      summary: `${active.length} active hazard cells • ${weather.condition}`,
      metrics: {
        activeHazards: active.length,
        maxSeverity: `${Math.round(maxSev * 100)}%`,
        windKmh: Math.round(weather.windSpeedKmh),
      },
      recentOutput: fastest
        ? `${fastest.name} expanding +${(fastest.growthRateKmPerTick * 10).toFixed(1)} km/hr.`
        : 'Atmospheric conditions nominal.',
    };

    const shouldSpeak = tick % 3 === 1 && fastest;
    const message: SwarmDebateMessage | undefined = shouldSpeak
      ? {
          id: `msg-w-${tick}`,
          tick,
          timestamp: formatSimulationTime(tick),
          fromAgent: 'weather',
          toAgent: 'route',
          severity: maxSev > 0.8 ? 'warning' : 'info',
          category: 'hazard',
          message: `Weather Sentinel → Route Safety: ${fastest.name} expanding (${fastest.radiusKm.toFixed(2)} km radius, severity ${Math.round(fastest.severity * 100)}%). Projected corridor breach at T+25 min.`,
        }
      : undefined;

    return { state, message };
  },
};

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
    const lowFuel = vehicles.filter((v) => v.fuelPct < 35);

    const state: AgentState = {
      ...prev,
      status: enRoute > 0 ? 'Sensing' : 'Idle',
      lastRunTick: tick,
      cycleCount: prev.cycleCount + 1,
      summary: `${available} ready • ${enRoute} active missions • ${lowFuel.length} low fuel`,
      metrics: {
        available,
        enRoute,
        lowFuel: lowFuel.length,
      },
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

/**
 * Inventory Scout Agent: audits depot/hospital/shelter commodity runway hours
 * and generates automated restock orders when reserves fall below 36h.
 */
export const inventoryScout: SwarmAgent<
  {
    tick: number;
    facilities: Facility[];
    existingRestocks: RestockOrder[];
    prev: AgentState;
  },
  { state: AgentState; restocks: RestockOrder[]; message?: SwarmDebateMessage }
> = {
  id: 'inventory',
  name: 'Inventory Scout Agent',
  run: ({ tick, facilities, existingRestocks, prev }) => {
    const criticalHubs: Array<{ fac: Facility; supply: SupplyType; hoursLeft: number }> = [];
    let expiryAlerts = 0;

    for (const fac of facilities) {
      if (!fac.operational) continue;
      (Object.keys(fac.stock) as SupplyType[]).forEach((supply) => {
        const burnPerHour = Math.max(1, fac.dailyBurn[supply] / 24);
        const hoursLeft = fac.stock[supply] / burnPerHour;
        if (hoursLeft < 36 && (fac.kind === 'shelter' || fac.kind === 'hospital')) {
          criticalHubs.push({ fac, supply, hoursLeft: Math.round(hoursLeft) });
        }
        if (fac.expiryRiskDays[supply] <= 7) {
          expiryAlerts++;
        }
      });
    }

    const newRestocks: RestockOrder[] = [];
    for (const item of criticalHubs.slice(0, 2)) {
      const alreadyQueued = existingRestocks.some(
        (r) => r.facilityId === item.fac.id && r.supplyType === item.supply && r.status === 'queued'
      );
      if (!alreadyQueued) {
        newRestocks.push({
          id: `rst-${tick}-${item.fac.id}-${item.supply}`,
          facilityId: item.fac.id,
          facilityName: item.fac.name,
          supplyType: item.supply,
          quantity: item.supply === 'water' ? 1800 : 900,
          reason: `Depletion in ~${item.hoursLeft}h at current occupancy burn`,
          urgency: item.hoursLeft < 24 ? 'high' : 'medium',
          createdTick: tick,
          status: 'queued',
        });
      }
    }

    const topAlert = criticalHubs.sort((a, b) => a.hoursLeft - b.hoursLeft)[0];

    const state: AgentState = {
      ...prev,
      status: criticalHubs.length > 0 ? 'Reasoning' : 'Sensing',
      lastRunTick: tick,
      cycleCount: prev.cycleCount + 1,
      summary: `${criticalHubs.length} shortage risks • ${expiryAlerts} expiry alerts`,
      metrics: {
        criticalHubs: criticalHubs.length,
        expiryAlerts,
        restocksQueued: existingRestocks.length + newRestocks.length,
      },
      recentOutput: topAlert
        ? `${topAlert.fac.name}: ${topAlert.supply} runway ~${topAlert.hoursLeft}h.`
        : 'All depots and shelters above 36h reserve threshold.',
    };

    const message: SwarmDebateMessage | undefined =
      newRestocks.length > 0 && topAlert
        ? {
            id: `msg-i-${tick}`,
            tick,
            timestamp: formatSimulationTime(tick),
            fromAgent: 'inventory',
            toAgent: 'orchestrator',
            severity: topAlert.hoursLeft < 24 ? 'critical' : 'warning',
            category: 'inventory',
            message: `Inventory Scout → Orchestrator: ${topAlert.fac.name} ${topAlert.supply} drops below ${topAlert.hoursLeft}h runway. Auto-generated restock order (${newRestocks[0].quantity} units).`,
          }
        : undefined;

    return { state, restocks: newRestocks, message };
  },
};

/**
 * Needs Triage Agent: scores active SOS requests (0-100) using explainable factors
 * and elevates Priority-1 clusters to the Orchestrator.
 */
export const needsTriage: SwarmAgent<
  { tick: number; sosRequests: SOSRequest[]; prev: AgentState },
  { state: AgentState; updatedSos: SOSRequest[]; message?: SwarmDebateMessage }
> = {
  id: 'triage',
  name: 'Needs Triage Agent',
  run: ({ tick, sosRequests, prev }) => {
    const activeList: SOSRequest[] = [];
    const updatedSos = sosRequests.map((sos) => {
      if (sos.createdTick > tick || sos.status === 'fulfilled') return sos;
      const waitTicks = Math.max(0, tick - sos.createdTick);
      const { score, breakdown } = computeUrgencyScore(
        sos.peopleCount,
        sos.vulnerableCount,
        sos.medicalSeverity,
        waitTicks,
        sos.category
      );
      const nextStatus = sos.status === 'pending' ? 'triaged' : sos.status;
      const updated: SOSRequest = {
        ...sos,
        urgencyScore: score,
        urgencyBreakdown: breakdown,
        status: nextStatus,
      };
      activeList.push(updated);
      return updated;
    });

    const pendingOrTriaged = activeList
      .filter((s) => s.status === 'triaged' || s.status === 'pending')
      .sort((a, b) => b.urgencyScore - a.urgencyScore);

    const top = pendingOrTriaged[0];
    const criticalCount = pendingOrTriaged.filter((s) => s.urgencyScore >= 75).length;

    const state: AgentState = {
      ...prev,
      status: pendingOrTriaged.length > 0 ? 'Reasoning' : 'Idle',
      lastRunTick: tick,
      cycleCount: prev.cycleCount + 1,
      summary: `${pendingOrTriaged.length} waiting SOS • ${criticalCount} critical (>=75)`,
      metrics: {
        waitingSos: pendingOrTriaged.length,
        criticalCount,
        topScore: top?.urgencyScore ?? 0,
      },
      recentOutput: top
        ? `Top priority: ${top.id} (${top.category}, score ${top.urgencyScore}/100, ${top.peopleCount} people).`
        : 'All active SOS requests assigned or fulfilled.',
    };

    const message: SwarmDebateMessage | undefined =
      tick % 4 === 1 && top
        ? {
            id: `msg-t-${tick}`,
            tick,
            timestamp: formatSimulationTime(tick),
            fromAgent: 'triage',
            toAgent: 'orchestrator',
            severity: top.urgencyScore >= 80 ? 'critical' : 'info',
            category: 'triage',
            message: `Needs Triage → Orchestrator: ${top.id} scored ${top.urgencyScore}/100 (${top.peopleCount} people, ${top.vulnerableCount} vulnerable, ${top.category}). Requesting immediate dispatch.`,
          }
        : undefined;

    return { state, updatedSos, message };
  },
};

