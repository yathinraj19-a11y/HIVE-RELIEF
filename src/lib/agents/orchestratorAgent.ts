import {
  ASSISTED_RISK_THRESHOLD,
  ASSISTED_URGENCY_THRESHOLD,
  HAZARD_BLOCK_SEVERITY,
} from '@/lib/constants';
import { pointNearHazard, segmentIntersectsHazard } from '@/lib/geo';
import { typedSupplyKeys } from '@/lib/parsers';
import { computeSafeRoute } from '@/lib/routing';
import type {
  AgentId,
  AgentState,
  AutonomyLevel,
  DecisionExplanation,
  Facility,
  HazardPolygon,
  NotificationItem,
  ReliefOrder,
  RestockOrder,
  RouteResult,
  SOSRequest,
  SwarmDebateMessage,
  Vehicle,
  WeatherState,
} from '@/types/swarm';
import { formatSimulationTime } from './clock';
import {
  buildDispatchExplanation,
  categoryToSupply,
  rankVehiclesForSos,
  selectDepotForSos,
} from './dispatchMatcher';
import { fleetTracker } from './fleetAgent';
import { inventoryScout } from './inventoryAgent';
import { needsTriage } from './triageAgent';
import { weatherSentinel } from './weatherAgent';

interface SwarmCycleInput {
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

interface SwarmCycleOutput {
  agents: Record<AgentId, AgentState>;
  newMessages: SwarmDebateMessage[];
  newOrders: ReliefOrder[];
  newRestockOrders: RestockOrder[];
  newNotifications: NotificationItem[];
  updatedSos: SOSRequest[];
  updatedVehicles: Vehicle[];
  updatedFacilities: Facility[];
}

function countBlockedInTransitOrders(orders: ReliefOrder[], hazards: HazardPolygon[]): number {
  return orders.filter((o) => {
    if (o.status !== 'in_transit') return false;
    const coords = o.route.coordinates;
    for (let idx = 0; idx < coords.length - 1; idx++) {
      const blocked = hazards.some(
        (h) =>
          h.active &&
          h.severity >= HAZARD_BLOCK_SEVERITY &&
          segmentIntersectsHazard(coords[idx], coords[idx + 1], h, 0.02)
      );
      if (blocked) return true;
    }
    return false;
  }).length;
}

function getApprovalReason(routeRisk: number, sosUrgency: number): string {
  return routeRisk >= ASSISTED_RISK_THRESHOLD
    ? `Elevated corridor risk (${routeRisk.toFixed(2)}) near expanding hazard`
    : `Critical Priority-1 medical/rescue escalation (Urgency ${sosUrgency}/100)`;
}

function buildOrderDebateMessages(params: {
  tick: number;
  sos: SOSRequest;
  chosen: Vehicle;
  depot: Facility;
  orderId: string;
  route: RouteResult;
  requiresApproval: boolean;
  approvalReason?: string;
  explanation: DecisionExplanation;
}): SwarmDebateMessage[] {
  const { tick, sos, chosen, depot, orderId, route, requiresApproval, approvalReason, explanation } = params;
  const messages: SwarmDebateMessage[] = [];
  const directBlocked = route.alternativesEvaluated.find((a) => a.blocked);
  if (directBlocked) {
    messages.push({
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
  }

  const msgText = requiresApproval
    ? `Orchestrator → Commander: Holding ${orderId} (${chosen.callsign} → ${sos.id}) for human sign-off — ${approvalReason}.`
    : `Orchestrator → ${chosen.callsign}: Approved & dispatched ${orderId} from ${depot.name} to ${sos.id} (ETA ${route.durationMin} min, risk ${route.riskScore.toFixed(2)}).`;

  messages.push({
    id: `msg-o-${tick}-${sos.id}`,
    tick,
    timestamp: formatSimulationTime(tick),
    fromAgent: 'orchestrator',
    toAgent: requiresApproval ? 'human' : 'fleet',
    severity: requiresApproval ? 'warning' : 'success',
    category: 'dispatch',
    message: msgText,
    explanation,
  });
  return messages;
}

function applyDispatchUpdates(params: {
  sos: SOSRequest;
  chosen: Vehicle;
  depot: Facility;
  order: ReliefOrder;
  reqItems: Record<string, number>;
  neededKg: number;
  requiresApproval: boolean;
  nextSos: SOSRequest[];
  nextVehicles: Vehicle[];
}): void {
  const { sos, chosen, depot, order, reqItems, neededKg, requiresApproval, nextSos, nextVehicles } = params;
  const sIdx = nextSos.findIndex((s) => s.id === sos.id);
  if (sIdx >= 0) {
    nextSos[sIdx] = {
      ...nextSos[sIdx],
      status: requiresApproval ? 'assigned' : 'en_route',
      assignedVehicleId: chosen.id,
      assignedOrderId: order.id,
    };
  }
  const vIdx = nextVehicles.findIndex((v) => v.id === chosen.id);
  if (vIdx >= 0) {
    nextVehicles[vIdx] = {
      ...nextVehicles[vIdx],
      status: requiresApproval ? 'available' : 'en_route',
      assignedOrderId: order.id,
      lat: depot.lat,
      lng: depot.lng,
      routeWaypoints: order.route.coordinates,
      routeIndex: 0,
      etaMinutes: order.route.durationMin,
      cargoLoadKg: Math.min(chosen.capacityKg, neededKg),
      cargoManifest: reqItems,
    };
  }
  for (const key of typedSupplyKeys(reqItems)) {
    depot.stock[key] = Math.max(0, depot.stock[key] - (reqItems[key] ?? 0));
  }
}

function dispatchSingleSos(params: {
  sos: SOSRequest;
  tick: number;
  autonomyLevel: AutonomyLevel;
  hazards: HazardPolygon[];
  nextFacilities: Facility[];
  nextVehicles: Vehicle[];
  nextSos: SOSRequest[];
}): { order: ReliefOrder; messages: SwarmDebateMessage[]; notification?: NotificationItem; blocked: boolean } | null {
  const { sos, tick, autonomyLevel, hazards, nextFacilities, nextVehicles, nextSos } = params;
  const reqItems = categoryToSupply(sos.category);
  const neededKg = Math.max(80, sos.peopleCount * 14);
  const depot = selectDepotForSos(nextFacilities, sos, reqItems);
  if (!depot) return null;

  const inFlood = hazards.some(
    (h) => h.active && (h.type === 'flood' || h.type === 'monsoon') && pointNearHazard([sos.lat, sos.lng], h, 0.2)
  );
  const ranked = rankVehiclesForSos(nextVehicles, depot, sos, inFlood, neededKg);
  const chosen = ranked[0]?.vehicle;
  if (!chosen) return null;

  const route = computeSafeRoute([depot.lat, depot.lng], [sos.lat, sos.lng], hazards, chosen.type);
  const requiresApproval =
    autonomyLevel === 'assisted' &&
    (route.riskScore >= ASSISTED_RISK_THRESHOLD || sos.urgencyScore >= ASSISTED_URGENCY_THRESHOLD);
  const explanation = buildDispatchExplanation({ sos, depot, chosen, route, candidates: ranked, hazards, inFlood });
  const orderId = `ORD-${tick}-${sos.id}`;
  const approvalReason = requiresApproval ? getApprovalReason(route.riskScore, sos.urgencyScore) : undefined;

  const order: ReliefOrder = {
    id: orderId, createdTick: tick, sosIds: [sos.id], fromFacilityId: depot.id, fromFacilityName: depot.name,
    toLat: sos.lat, toLng: sos.lng, toLabel: `${sos.id} (${sos.citizenName})`, vehicleId: chosen.id,
    vehicleCallsign: chosen.callsign, items: reqItems, route, status: requiresApproval ? 'pending_approval' : 'in_transit',
    priority: sos.urgencyScore, riskScore: route.riskScore, requiresApproval, approvalReason, explanation,
  };

  applyDispatchUpdates({ sos, chosen, depot, order, reqItems, neededKg, requiresApproval, nextSos, nextVehicles });
  const messages = buildOrderDebateMessages({ tick, sos, chosen, depot, orderId, route, requiresApproval, approvalReason, explanation });
  const notification = requiresApproval
    ? { id: `notif-app-${tick}-${orderId}`, title: 'Approval Required', message: `${orderId}: ${chosen.callsign} → ${sos.id} (${approvalReason})`, severity: 'warning' as const, tick, timestamp: formatSimulationTime(tick), read: false }
    : undefined;

  return { order, messages, notification, blocked: route.blockedByHazardIds.length > 0 };
}

function buildRouteAndOrchStates(params: {
  tick: number;
  autonomyLevel: AutonomyLevel;
  orders: ReliefOrder[];
  newOrders: ReliefOrder[];
  totalBlocked: number;
  prevRoute: AgentState;
  prevOrch: AgentState;
}): { route: AgentState; orchestrator: AgentState } {
  const { tick, autonomyLevel, orders, newOrders, totalBlocked, prevRoute, prevOrch } = params;
  const lastOrder = newOrders[newOrders.length - 1];
  const avgRisk =
    newOrders.length > 0
      ? (newOrders.reduce((s, o) => s + o.riskScore, 0) / newOrders.length).toFixed(2)
      : prevRoute.metrics.avgRisk;
  const activeOrders =
    orders.filter((o) => o.status === 'in_transit' || o.status === 'pending_approval').length + newOrders.length;
  const pendingApproval =
    orders.filter((o) => o.status === 'pending_approval').length +
    newOrders.filter((o) => o.status === 'pending_approval').length;

  const route: AgentState = {
    ...prevRoute,
    status: totalBlocked > 0 || newOrders.length > 0 ? 'Acting' : 'Sensing',
    lastRunTick: tick,
    cycleCount: prevRoute.cycleCount + 1,
    summary: `Safe A* active • ${totalBlocked} hazard conflicts resolved`,
    metrics: {
      blockedCorridors: totalBlocked,
      activeRoutes: orders.filter((o) => o.status === 'in_transit').length + newOrders.length,
      avgRisk,
    },
    recentOutput: lastOrder
      ? `Rerouted ${lastOrder.vehicleCallsign} around hazard (${lastOrder.route.distanceKm} km, risk ${lastOrder.riskScore.toFixed(2)}).`
      : prevRoute.recentOutput,
  };

  let orchRecent = prevOrch.recentOutput;
  if (lastOrder) {
    orchRecent = lastOrder.requiresApproval
      ? `Awaiting approval for ${lastOrder.id} (${lastOrder.vehicleCallsign}).`
      : `Dispatched ${lastOrder.vehicleCallsign} to ${lastOrder.sosIds[0]} (${lastOrder.route.durationMin}m ETA).`;
  }

  const orchestrator: AgentState = {
    ...prevOrch,
    status: newOrders.length > 0 ? 'Acting' : 'Idle',
    lastRunTick: tick,
    cycleCount: prevOrch.cycleCount + 1,
    summary: `Autonomy: ${autonomyLevel.toUpperCase()} • ${orders.length + newOrders.length} total orders`,
    metrics: { activeOrders, pendingApproval, autonomy: autonomyLevel },
    recentOutput: orchRecent,
  };

  return { route, orchestrator };
}

/**
 * Executes one collaborative 6-agent Swarm cycle coordinating sensing, routing, and dispatch.
 * @param input Snapshot of current simulation tick state.
 * @returns Updated agents, relief orders, restocks, debate messages, and entities.
 */
export function runSwarmCycle(input: SwarmCycleInput): SwarmCycleOutput {
  const { tick, autonomyLevel, weather, hazards, vehicles, facilities, sosRequests, orders, restockOrders, agents, maxNewDispatches = 2 } = input;
  const newMessages: SwarmDebateMessage[] = [];
  const newNotifications: NotificationItem[] = [];

  const wOut = weatherSentinel.run({ tick, weather, hazards, prev: agents.weather });
  const fOut = fleetTracker.run({ tick, vehicles, prev: agents.fleet });
  const iOut = inventoryScout.run({ tick, facilities, existingRestocks: restockOrders, prev: agents.inventory });
  const tOut = needsTriage.run({ tick, sosRequests, prev: agents.triage });
  for (const m of [wOut.message, fOut.message, iOut.message, tOut.message]) if (m) newMessages.push(m);

  const nextSos = [...tOut.updatedSos];
  const nextVehicles = vehicles.map((v) => ({ ...v }));
  const nextFacilities = facilities.map((f) => ({ ...f, stock: { ...f.stock } }));
  const newOrders: ReliefOrder[] = [];
  let routeBlockedCount = 0;

  if (autonomyLevel !== 'manual') {
    const candidates = nextSos
      .filter((s) => (s.status === 'triaged' || s.status === 'pending') && s.createdTick <= tick)
      .sort((a, b) => b.urgencyScore - a.urgencyScore)
      .slice(0, maxNewDispatches);
    for (const sos of candidates) {
      const res = dispatchSingleSos({ sos, tick, autonomyLevel, hazards, nextFacilities, nextVehicles, nextSos });
      if (!res) continue;
      if (res.blocked) routeBlockedCount++;
      newOrders.push(res.order);
      newMessages.push(...res.messages);
      if (res.notification) newNotifications.push(res.notification);
    }
  }

  const totalBlocked = routeBlockedCount + countBlockedInTransitOrders(orders, hazards);
  const { route, orchestrator } = buildRouteAndOrchStates({
    tick, autonomyLevel, orders, newOrders, totalBlocked, prevRoute: agents.route, prevOrch: agents.orchestrator,
  });

  return {
    agents: { weather: wOut.state, fleet: fOut.state, inventory: iOut.state, triage: tOut.state, route, orchestrator },
    newMessages, newOrders, newRestockOrders: iOut.restocks, newNotifications, updatedSos: nextSos, updatedVehicles: nextVehicles, updatedFacilities: nextFacilities,
  };
}
