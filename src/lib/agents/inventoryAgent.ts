import { formatSimulationTime, type SwarmAgent } from '@/lib/agents/clock';
import { CRITICAL_RUNWAY_HOURS, EXPIRY_ALERT_DAYS, LOW_RUNWAY_HOURS } from '@/lib/constants';
import { SUPPLY_KEYS } from '@/lib/parsers';
import type { AgentState, Facility, RestockOrder, SupplyType, SwarmDebateMessage } from '@/types/swarm';

interface CriticalHub {
  fac: Facility;
  supply: SupplyType;
  hoursLeft: number;
}

function scanFacilities(facilities: Facility[]): { criticalHubs: CriticalHub[]; expiryAlerts: number } {
  const criticalHubs: CriticalHub[] = [];
  let expiryAlerts = 0;

  for (const fac of facilities) {
    if (!fac.operational) continue;
    for (const supply of SUPPLY_KEYS) {
      const burnPerHour = Math.max(1, fac.dailyBurn[supply] / 24);
      const hoursLeft = fac.stock[supply] / burnPerHour;
      if (hoursLeft < LOW_RUNWAY_HOURS && (fac.kind === 'shelter' || fac.kind === 'hospital')) {
        criticalHubs.push({ fac, supply, hoursLeft: Math.round(hoursLeft) });
      }
      if (fac.expiryRiskDays[supply] <= EXPIRY_ALERT_DAYS) expiryAlerts++;
    }
  }
  return { criticalHubs, expiryAlerts };
}

function buildRestocks(
  tick: number,
  criticalHubs: CriticalHub[],
  existingRestocks: RestockOrder[]
): RestockOrder[] {
  const restocks: RestockOrder[] = [];
  for (const item of criticalHubs.slice(0, 2)) {
    const queued = existingRestocks.some(
      (r) => r.facilityId === item.fac.id && r.supplyType === item.supply && r.status === 'queued'
    );
    if (queued) continue;
    restocks.push({
      id: `rst-${tick}-${item.fac.id}-${item.supply}`,
      facilityId: item.fac.id,
      facilityName: item.fac.name,
      supplyType: item.supply,
      quantity: item.supply === 'water' ? 1800 : 900,
      reason: `Depletion in ~${item.hoursLeft}h at current occupancy burn`,
      urgency: item.hoursLeft < CRITICAL_RUNWAY_HOURS ? 'high' : 'medium',
      createdTick: tick,
      status: 'queued',
    });
  }
  return restocks;
}

/**
 * Inventory Scout Agent: audits depot/hospital/shelter commodity runway hours
 * and generates automated restock orders when reserves fall below threshold.
 */
export const inventoryScout: SwarmAgent<
  { tick: number; facilities: Facility[]; existingRestocks: RestockOrder[]; prev: AgentState },
  { state: AgentState; restocks: RestockOrder[]; message?: SwarmDebateMessage }
> = {
  id: 'inventory',
  name: 'Inventory Scout Agent',
  run: ({ tick, facilities, existingRestocks, prev }) => {
    const { criticalHubs, expiryAlerts } = scanFacilities(facilities);
    const restocks = buildRestocks(tick, criticalHubs, existingRestocks);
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
        restocksQueued: existingRestocks.length + restocks.length,
      },
      recentOutput: topAlert
        ? `${topAlert.fac.name}: ${topAlert.supply} runway ~${topAlert.hoursLeft}h.`
        : `All depots and shelters above ${LOW_RUNWAY_HOURS}h reserve threshold.`,
    };

    const message: SwarmDebateMessage | undefined =
      restocks.length > 0 && topAlert
        ? {
            id: `msg-i-${tick}`,
            tick,
            timestamp: formatSimulationTime(tick),
            fromAgent: 'inventory',
            toAgent: 'orchestrator',
            severity: topAlert.hoursLeft < CRITICAL_RUNWAY_HOURS ? 'critical' : 'warning',
            category: 'inventory',
            message: `Inventory Scout → Orchestrator: ${topAlert.fac.name} ${topAlert.supply} drops below ${topAlert.hoursLeft}h runway. Auto-generated restock order (${restocks[0].quantity} units).`,
          }
        : undefined;

    return { state, restocks, message };
  },
};
