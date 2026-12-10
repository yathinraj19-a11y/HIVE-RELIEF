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
import {
  fleetTracker,
  formatSimulationTime,
  inventoryScout,
  needsTriage,
  weatherSentinel,
} from './sensingAgents';

/**
 * Maps an SOS category to its standard relief supply manifest.
 * @param cat Citizen emergency category.
 * @returns Required unit counts across essential commodities.
 */
export function categoryToSupply(cat: SOSCategory): Record<SupplyType, number> {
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

/**
 * Executes one collaborative 6-agent Swarm cycle:
 * 1. Weather Sentinel, Fleet Tracker, Inventory Scout, and Needs Triage gather state.
 * 2. Orchestrator matches highest-urgency SOS needs to stocked depots and optimal vehicles.
 * 3. Route Safety computes hazard-aware A* routes and resolves blocked corridor conflicts.
 * 4. High-risk dispatches in 'assisted' autonomy mode are gated for Human-in-the-Loop approval.
 * @param input Snapshot of current tick simulation state.
 * @returns Updated agents, orders, restocks, debate messages, and entity lists.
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

  const nextSos = [...tOut.updatedSos];
  const nextVehicles = vehicles.map((v) => ({ ...v }));
  const nextFacilities = facilities.map((f) => ({ ...f, stock: { ...f.stock } }));
  const newOrders: ReliefOrder[] = [];

  let routeBlockedCount = 0;
  let lastRouteMsg = agents.route.recentOutput;
  let lastOrchMsg = agents.orchestrator.recentOutput;

  if (autonomyLevel !== 'manual') {
    const candidates = nextSos
      .filter((s) => (s.status === 'triaged' || s.status === 'pending') && s.createdTick <= tick)
      .sort((a, b) => b.urgencyScore - a.urgencyScore)
      .slice(0, maxNewDispatches);

    for (const sos of candidates) {
      const reqItems = categoryToSupply(sos.category);
      const neededKg = Math.max(80, sos.peopleCount * 14);

      const depot = nextFacilities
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
        .sort((a, b) => a.distKm - b.distKm)[0]?.fac;

      if (!depot) continue;

      const inFlood = hazards.some(
        (h) =>
          h.active &&
          (h.type === 'flood' || h.type === 'monsoon') &&
          pointNearHazard([sos.lat, sos.lng], h, 0.2)
      );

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
          return { vehicle: v, scoreDist: distToDepot + terrainBonus + capPenalty };
        })
        .sort((a, b) => a.scoreDist - b.scoreDist);

      const chosen = availableVehs[0]?.vehicle;
      if (!chosen) continue;

      const route = computeSafeRoute([depot.lat, depot.lng], [sos.lat, sos.lng], hazards, chosen.type);
      if (route.blockedByHazardIds.length > 0) routeBlockedCount++;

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

      (Object.keys(reqItems) as SupplyType[]).forEach((k) => {
        depot.stock[k] = Math.max(0, depot.stock[k] - (reqItems[k] ?? 0));
      });

      const directBlocked = route.alternativesEvaluated.find((a) => a.blocked);
      if (directBlocked) {
        newMessages.push({
          id: `msg-r-${tick}-${sos.id}`,
          tick,
          timestamp: formatSimulationTime(tick),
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
        timestamp: formatSimulationTime(tick),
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
          timestamp: formatSimulationTime(tick),
          read: false,
        });
      }
    }
  }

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

