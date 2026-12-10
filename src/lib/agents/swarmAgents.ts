import { computeUrgencyScore } from '@/data/sosEvents';
import { haversineKm, pointNearHazard, segmentIntersectsHazard } from '@/lib/geo';
import { computeSafeRoute } from '@/lib/routing';
import {
  AgentId,
  AgentState,
  AutonomyLevel,
  DecisionAlternative,
  DecisionExplanation,
  Facility,
  HazardPolygon,
  NotificationItem,
  ReliefOrder,
  RestockOrder,
  SOSCategory,
  SOSRequest,
  SupplyType,
  SwarmDebateMessage,
  Vehicle,
  WeatherState,
} from '@/types/swarm';

export interface SwarmAgent<TInput, TOutput> {
  id: AgentId;
  name: string;
  run: (input: TInput) => TOutput;
}

export const INITIAL_AGENT_STATES: Record<AgentId, AgentState> = {
  weather: {
    id: 'weather',
    name: 'Weather Sentinel Agent',
    shortName: 'Weather Sentinel',
    role: 'Atmospheric telemetry & hazard polygon growth forecasting',
    status: 'Sensing',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Monitoring Open-Meteo telemetry + active hazard vectors.',
    metrics: { activeHazards: 3, maxSeverity: '88%', windKmh: 44 },
    recentOutput: 'Tracking Bellandur & Vrishabhavathi expansion cones.',
    logicDescription:
      'Ingests Open-Meteo precipitation, wind, and simulated disaster parameters to project polygon expansion vectors at T+25 min.',
    color: '#06b6d4',
  },
  fleet: {
    id: 'fleet',
    name: 'Fleet Tracker Agent',
    shortName: 'Fleet Tracker',
    role: 'Multi-modal vehicle telemetry, fuel & capacity dispatch readiness',
    status: 'Sensing',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Tracking 32 vehicles (trucks, vans, boats, drones) across grid.',
    metrics: { available: 26, enRoute: 6, lowFuel: 1 },
    recentOutput: 'Amphibious boats positioned near submerged south-east lakes.',
    logicDescription:
      'Continuously polls GPS coordinates, fuel reserves (<30% alert), payload utilization, and terrain compatibility (boat vs truck vs drone).',
    color: '#3b82f6',
  },
  inventory: {
    id: 'inventory',
    name: 'Inventory Scout Agent',
    shortName: 'Inventory Scout',
    role: 'Depot/hospital/shelter stock monitoring & depletion prediction',
    status: 'Reasoning',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Auditing 15 supply hubs & 10 shelters for shortage/expiry risk.',
    metrics: { criticalHubs: 4, expiryAlerts: 3, restocksQueued: 2 },
    recentOutput: 'Flagged Bellandur Camp water depletion (<29h); restock queued.',
    logicDescription:
      'Computes stock-to-burn runway hours across 6 essential commodities, detects expiry windows <10 days, and emits automated restock requests.',
    color: '#10b981',
  },
  triage: {
    id: 'triage',
    name: 'Needs Triage Agent',
    shortName: 'Needs Triage',
    role: 'SOS urgency scoring, vulnerability weighting & spatial clustering',
    status: 'Reasoning',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Prioritizing active citizen SOS queue with explainable urgency.',
    metrics: { activeSos: 12, criticalCount: 4, topScore: 92 },
    recentOutput: 'Elevated medical & elderly-trapped SOS clusters to Priority-1.',
    logicDescription:
      'Scores SOS events 0–100 using weighted people count (25%), vulnerable citizens (25%), medical severity (35%), and wait-time escalation (15%).',
    color: '#ec4899',
  },
  route: {
    id: 'route',
    name: 'Route Safety Agent',
    shortName: 'Route Safety',
    role: 'Hazard-aware A* pathfinding & dynamic detour re-planning',
    status: 'Acting',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Evaluating road graph edge weights against expanding hazards.',
    metrics: { blockedEdges: 5, avgRisk: '0.16', replans: 1 },
    recentOutput: 'Avoided Bellandur Causeway; routed convoy via Sarjapur ORR.',
    logicDescription:
      'Executes hazard-penalized A* pathfinding on the 36-node road network; triggers instant reroutes when active waypoints intersect expanding polygons.',
    color: '#f59e0b',
  },
  orchestrator: {
    id: 'orchestrator',
    name: 'Orchestrator (Dispatcher) Agent',
    shortName: 'Orchestrator',
    role: 'End-to-end matching, conflict resolution & human-in-the-loop gating',
    status: 'Acting',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Coordinating needs → depots → fleet → safe routes autonomously.',
    metrics: { activeOrders: 5, pendingApproval: 1, autonomy: 'assisted' },
    recentOutput: 'Dispatched TRK-07 & BOT-01; requested Commander sign-off on high-risk leg.',
    logicDescription:
      'Resolves multi-agent conflicts (e.g., speed vs safety, low-fuel warnings) via weighted utility scoring and escalates high-risk dispatches (>=0.45) for human approval.',
    color: '#a855f7',
  },
};

function categoryToSupply(cat: SOSCategory): Record<SupplyType, number> {
  switch (cat) {
    case 'water':
      return { water: 450, food: 80, medicine: 10, blankets: 20, fuel: 0, medical_kits: 5 };
    case 'food':
      return { water: 150, food: 420, medicine: 10, blankets: 30, fuel: 0, medical_kits: 5 };
    case 'medical':
      return { water: 100, food: 60, medicine: 180, blankets: 20, fuel: 0, medical_kits: 65 };
    case 'rescue':
      return { water: 120, food: 90, medicine: 40, blankets: 60, fuel: 0, medical_kits: 35 };
    case 'shelter':
      return { water: 200, food: 160, medicine: 25, blankets: 140, fuel: 0, medical_kits: 15 };
  }
}

export interface SwarmCycleInput {
  tick: number;
  autonomyLevel: AutonomyLevel;
  weather: WeatherState;
  hazards: HazardPolygon[];
  vehicles: Vehicle[];
  facilities: Facility[];
  sosRequests: SOSRequest[];
  orders: ReliefOrder[];
  restockOrders: RestockOrder[];
  agents: Record<AgentId, AgentState>;
  maxNewDispatches?: number;
}

export interface SwarmCycleOutput {
  agents: Record<AgentId, AgentState>;
  newMessages: SwarmDebateMessage[];
  newOrders: ReliefOrder[];
  newRestockOrders: RestockOrder[];
  newNotifications: NotificationItem[];
  updatedSos: SOSRequest[];
  updatedVehicles: Vehicle[];
  updatedFacilities: Facility[];
}

function nowTime(tick: number): string {
  const baseMin = 10 * 60 + tick * 2;
  const hh = String(Math.floor(baseMin / 60) % 24).padStart(2, '0');
  const mm = String(baseMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * 1. Weather Sentinel Agent
 */
const weatherSentinel: SwarmAgent<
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
          timestamp: nowTime(tick),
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
 * 2. Fleet Tracker Agent
 */
const fleetTracker: SwarmAgent<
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
            timestamp: nowTime(tick),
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
 * 3. Inventory Scout Agent
 */
const inventoryScout: SwarmAgent<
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
            timestamp: nowTime(tick),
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
 * 4. Needs Triage Agent
 */
const needsTriage: SwarmAgent<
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
      const updated = {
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
            timestamp: nowTime(tick),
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

/**
 * 5 & 6. Route Safety + Orchestrator Swarm Cycle
 */
export function runSwarmCycle(input: SwarmCycleInput): SwarmCycleOutput {
  const {
    tick,
    autonomyLevel,
    weather,
    hazards,
    vehicles,
    facilities,
    sosRequests,
    orders,
    restockOrders,
    agents,
    maxNewDispatches = 2,
  } = input;

  const newMessages: SwarmDebateMessage[] = [];
  const newNotifications: NotificationItem[] = [];

  // Run sensing & triage agents
  const wOut = weatherSentinel.run({ tick, weather, hazards, prev: agents.weather });
  if (wOut.message) newMessages.push(wOut.message);

  const fOut = fleetTracker.run({ tick, vehicles, prev: agents.fleet });
  if (fOut.message) newMessages.push(fOut.message);

  const iOut = inventoryScout.run({
    tick,
    facilities,
    existingRestocks: restockOrders,
    prev: agents.inventory,
  });
  if (iOut.message) newMessages.push(iOut.message);

  const tOut = needsTriage.run({ tick, sosRequests, prev: agents.triage });
  if (tOut.message) newMessages.push(tOut.message);

  // Clone mutable arrays for dispatching
  const nextSos = [...tOut.updatedSos];
  const nextVehicles = vehicles.map((v) => ({ ...v }));
  const nextFacilities = facilities.map((f) => ({
    ...f,
    stock: { ...f.stock },
  }));
  const newOrders: ReliefOrder[] = [];

  let routeBlockedCount = 0;
  let lastRouteMsg = agents.route.recentOutput;
  let lastOrchMsg = agents.orchestrator.recentOutput;

  // Orchestrator matches highest-urgency unassigned SOS to optimal depot + vehicle + route
  if (autonomyLevel !== 'manual') {
    const candidates = nextSos
      .filter((s) => (s.status === 'triaged' || s.status === 'pending') && s.createdTick <= tick)
      .sort((a, b) => b.urgencyScore - a.urgencyScore)
      .slice(0, maxNewDispatches);

    for (const sos of candidates) {
      const reqItems = categoryToSupply(sos.category);
      const neededKg = Math.max(80, sos.peopleCount * 14);

      // Select operational depot/warehouse with stock
      const candidateDepots = nextFacilities
        .filter((f) => f.operational && (f.kind === 'depot' || f.kind === 'warehouse'))
        .map((f) => ({
          fac: f,
          distKm: haversineKm([f.lat, f.lng], [sos.lat, sos.lng]),
          hasStock:
            f.stock.water >= (reqItems.water ?? 0) &&
            f.stock.food >= (reqItems.food ?? 0) &&
            f.stock.medicine >= (reqItems.medicine ?? 0),
        }))
        .filter((d) => d.hasStock)
        .sort((a, b) => a.distKm - b.distKm);

      const depot = candidateDepots[0]?.fac;
      if (!depot) continue;

      // Check if SOS is inside a flood polygon -> prefer boat or drone
      const inFlood = hazards.some(
        (h) => h.active && (h.type === 'flood' || h.type === 'monsoon') && pointNearHazard([sos.lat, sos.lng], h, 0.2)
      );

      // Evaluate top 3 available vehicles for swarm explainability
      const availableVehs = nextVehicles
        .filter(
          (v) =>
            v.operational &&
            v.status === 'available' &&
            v.fuelPct >= 30 &&
            (v.type !== 'drone' || sos.category === 'medical')
        )
        .map((v) => {
          const distToDepot = haversineKm([v.lat, v.lng], [depot.lat, depot.lng]);
          const terrainBonus =
            inFlood && v.type === 'boat' ? -6 : sos.category === 'medical' && v.type === 'drone' ? -5 : 0;
          const capPenalty = v.capacityKg < neededKg && v.type !== 'drone' ? 6 : 0;
          return {
            vehicle: v,
            scoreDist: distToDepot + terrainBonus + capPenalty,
          };
        })
        .sort((a, b) => a.scoreDist - b.scoreDist);

      const chosen = availableVehs[0]?.vehicle;
      if (!chosen) continue;

      // Route Safety Agent computes depot -> SOS safe A* route
      const route = computeSafeRoute(
        [depot.lat, depot.lng],
        [sos.lat, sos.lng],
        hazards,
        chosen.type
      );

      if (route.blockedByHazardIds.length > 0) {
        routeBlockedCount++;
      }

      const requiresApproval =
        autonomyLevel === 'assisted' && (route.riskScore >= 0.45 || sos.urgencyScore >= 88);

      const alternatives: DecisionAlternative[] = availableVehs.slice(0, 3).map((cand, idx) => {
        const altRoute =
          idx === 0
            ? route
            : computeSafeRoute([depot.lat, depot.lng], [sos.lat, sos.lng], hazards, cand.vehicle.type);
        const utilScore = Math.max(
          15,
          Math.round(98 - altRoute.riskScore * 45 - altRoute.durationMin * 0.9 - idx * 6)
        );
        return {
          option: `${cand.vehicle.callsign} (${cand.vehicle.type}) from ${depot.name.split(' ')[0]}`,
          score: utilScore,
          risk: altRoute.riskScore,
          etaMin: altRoute.durationMin,
          rejectedReason:
            idx === 0
              ? undefined
              : altRoute.riskScore > route.riskScore
                ? 'Higher hazard exposure along route'
                : 'Longer dispatch positioning time',
        };
      });

      const explanation: DecisionExplanation = {
        title: `Dispatch ${chosen.callsign} → ${sos.id}`,
        summary: `Assigned ${chosen.callsign} (${chosen.type}) from ${depot.name} to serve ${sos.peopleCount} citizens (${sos.category}).`,
        inputs: {
          'SOS Urgency': `${sos.urgencyScore}/100`,
          'People / Vulnerable': `${sos.peopleCount} / ${sos.vulnerableCount}`,
          'Source Hub': depot.name,
          'Vehicle Fuel': `${Math.round(chosen.fuelPct)}%`,
          'Route Distance': `${route.distanceKm} km`,
          'Route Risk': route.riskScore.toFixed(2),
        },
        alternatives,
        chosenOption: alternatives[0]?.option ?? chosen.callsign,
        rationale:
          inFlood && chosen.type === 'boat'
            ? `Target lies inside flood polygon; selected amphibious ${chosen.callsign} to bypass submerged roads with ${route.riskScore.toFixed(2)} risk.`
            : route.alternativesEvaluated.some((a) => a.blocked)
              ? `Direct corridor blocked by active hazard; Route Safety Agent selected safe detour (+${route.durationMin} min ETA, risk ${route.riskScore.toFixed(2)}).`
              : `Optimal utility score combining shortest safe ETA (${route.durationMin} min), ${Math.round(chosen.fuelPct)}% fuel reserve, and ${route.riskScore.toFixed(2)} corridor risk.`,
        confidence: Number((0.94 - route.riskScore * 0.25).toFixed(2)),
        llmPowered: false,
        modelUsed: 'deterministic-swarm-v2',
      };

      const orderId = `ORD-${tick}-${sos.id}`;
      const order: ReliefOrder = {
        id: orderId,
        createdTick: tick,
        sosIds: [sos.id],
        fromFacilityId: depot.id,
        fromFacilityName: depot.name,
        toLat: sos.lat,
        toLng: sos.lng,
        toLabel: `${sos.id} (${sos.citizenName})`,
        vehicleId: chosen.id,
        vehicleCallsign: chosen.callsign,
        items: reqItems,
        route,
        status: requiresApproval ? 'pending_approval' : 'in_transit',
        priority: sos.urgencyScore,
        riskScore: route.riskScore,
        requiresApproval,
        approvalReason: requiresApproval
          ? route.riskScore >= 0.45
            ? `Elevated corridor risk (${route.riskScore.toFixed(2)}) near expanding hazard`
            : `Critical Priority-1 medical/rescue escalation (Urgency ${sos.urgencyScore}/100)`
          : undefined,
        explanation,
      };

      newOrders.push(order);

      // Update SOS & Vehicle & Depot stock
      const sosIdx = nextSos.findIndex((s) => s.id === sos.id);
      if (sosIdx >= 0) {
        nextSos[sosIdx] = {
          ...nextSos[sosIdx],
          status: requiresApproval ? 'assigned' : 'en_route',
          assignedVehicleId: chosen.id,
          assignedOrderId: orderId,
        };
      }

      const vehIdx = nextVehicles.findIndex((v) => v.id === chosen.id);
      if (vehIdx >= 0) {
        nextVehicles[vehIdx] = {
          ...nextVehicles[vehIdx],
          status: requiresApproval ? 'available' : 'en_route',
          assignedOrderId: orderId,
          lat: depot.lat,
          lng: depot.lng,
          routeWaypoints: route.coordinates,
          routeIndex: 0,
          etaMinutes: route.durationMin,
          cargoLoadKg: Math.min(chosen.capacityKg, neededKg),
          cargoManifest: reqItems,
        };
      }

      // Deduct depot stock
      (Object.keys(reqItems) as SupplyType[]).forEach((k) => {
        depot.stock[k] = Math.max(0, depot.stock[k] - (reqItems[k] ?? 0));
      });

      // Emit Swarm Debate messages showing Route <-> Orchestrator collaboration
      const directBlocked = route.alternativesEvaluated.find((a) => a.blocked);
      if (directBlocked) {
        newMessages.push({
          id: `msg-r-${tick}-${sos.id}`,
          tick,
          timestamp: nowTime(tick),
          fromAgent: 'route',
          toAgent: 'orchestrator',
          severity: 'warning',
          category: 'routing',
          message: `Route Safety → Orchestrator: ${directBlocked.label} blocked by hazard (risk ${directBlocked.riskScore.toFixed(2)}). Proposing safe detour (${route.durationMin} min, risk ${route.riskScore.toFixed(2)}).`,
          explanation,
        });
        lastRouteMsg = `Rerouted ${chosen.callsign} around hazard (${route.distanceKm} km, risk ${route.riskScore.toFixed(2)}).`;
      }

      newMessages.push({
        id: `msg-o-${tick}-${sos.id}`,
        tick,
        timestamp: nowTime(tick),
        fromAgent: 'orchestrator',
        toAgent: requiresApproval ? 'human' : 'fleet',
        severity: requiresApproval ? 'warning' : 'success',
        category: 'dispatch',
        message: requiresApproval
          ? `Orchestrator → Commander: Holding ${orderId} (${chosen.callsign} → ${sos.id}) for human sign-off — ${order.approvalReason}.`
          : `Orchestrator → ${chosen.callsign}: Approved & dispatched ${orderId} from ${depot.name} to ${sos.id} (ETA ${route.durationMin} min, risk ${route.riskScore.toFixed(2)}).`,
        explanation,
      });

      lastOrchMsg = requiresApproval
        ? `Awaiting approval for ${orderId} (${chosen.callsign}).`
        : `Dispatched ${chosen.callsign} to ${sos.id} (${route.durationMin}m ETA).`;

      if (requiresApproval) {
        newNotifications.push({
          id: `notif-app-${tick}-${orderId}`,
          title: 'Approval Required',
          message: `${orderId}: ${chosen.callsign} → ${sos.id} (${order.approvalReason})`,
          severity: 'warning',
          tick,
          timestamp: nowTime(tick),
          read: false,
        });
      }
    }
  }

  // Also detect any active in-transit route now intersecting an expanded hazard
  const blockedRouteOrders = orders.filter((o) => {
    if (o.status !== 'in_transit') return false;
    const coords = o.route.coordinates;
    for (let idx = 0; idx < coords.length - 1; idx++) {
      for (const h of hazards) {
        if (h.active && h.severity >= 0.7 && segmentIntersectsHazard(coords[idx], coords[idx + 1], h, 0.02)) {
          return true;
        }
      }
    }
    return false;
  });

  const routeState: AgentState = {
    ...agents.route,
    status: blockedRouteOrders.length > 0 || newOrders.length > 0 ? 'Acting' : 'Sensing',
    lastRunTick: tick,
    cycleCount: agents.route.cycleCount + 1,
    summary: `Safe A* active • ${routeBlockedCount + blockedRouteOrders.length} hazard conflicts resolved`,
    metrics: {
      blockedCorridors: routeBlockedCount + blockedRouteOrders.length,
      activeRoutes: orders.filter((o) => o.status === 'in_transit').length + newOrders.length,
      avgRisk:
        newOrders.length > 0
          ? (newOrders.reduce((s, o) => s + o.riskScore, 0) / newOrders.length).toFixed(2)
          : agents.route.metrics.avgRisk,
    },
    recentOutput: lastRouteMsg,
  };

  const orchState: AgentState = {
    ...agents.orchestrator,
    status: newOrders.length > 0 ? 'Acting' : 'Idle',
    lastRunTick: tick,
    cycleCount: agents.orchestrator.cycleCount + 1,
    summary: `Autonomy: ${autonomyLevel.toUpperCase()} • ${orders.length + newOrders.length} total orders`,
    metrics: {
      activeOrders:
        orders.filter((o) => o.status === 'in_transit' || o.status === 'pending_approval').length +
        newOrders.length,
      pendingApproval:
        orders.filter((o) => o.status === 'pending_approval').length +
        newOrders.filter((o) => o.status === 'pending_approval').length,
      autonomy: autonomyLevel,
    },
    recentOutput: lastOrchMsg,
  };

  return {
    agents: {
      weather: wOut.state,
      fleet: fOut.state,
      inventory: iOut.state,
      triage: tOut.state,
      route: routeState,
      orchestrator: orchState,
    },
    newMessages,
    newOrders,
    newRestockOrders: iOut.restocks,
    newNotifications,
    updatedSos: nextSos,
    updatedVehicles: nextVehicles,
    updatedFacilities: nextFacilities,
  };
}

