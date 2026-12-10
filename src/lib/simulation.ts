import { INITIAL_FACILITIES } from '@/data/facilities';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import { INITIAL_SOS_EVENTS } from '@/data/sosEvents';
import { INITIAL_VEHICLES } from '@/data/vehicles';
import { INITIAL_AGENT_STATES, runSwarmCycle } from '@/lib/agents/swarmAgents';
import { buildPolygonVertices } from '@/lib/geo';
import {
  advanceVehiclesAndOrders,
  depleteFacilities,
  expandHazards,
} from '@/lib/simulationHelpers';
import type {
  AgentId,
  AgentState,
  AutonomyLevel,
  Facility,
  HazardPolygon,
  NotificationItem,
  ReliefOrder,
  RestockOrder,
  ScenarioPreset,
  SOSRequest,
  SwarmDebateMessage,
  SwarmMetrics,
  Vehicle,
  WeatherState,
} from '@/types/swarm';

/**
 * Builds runtime hazard polygons with initial vertices and T+25m forecast boundaries
 * from a static scenario preset.
 * @param preset Selected disaster scenario preset.
 * @returns Hydrated `HazardPolygon[]`.
 */
export function buildHazardsForPreset(preset: ScenarioPreset): HazardPolygon[] {
  return preset.hazards.map((h, i) => {
    const projectedCenter: [number, number] = [
      h.center[0] + h.driftLatPerTick * 8,
      h.center[1] + h.driftLngPerTick * 8,
    ];
    const projectedRadius = h.radiusKm + h.growthRateKmPerTick * 8;
    return {
      ...h,
      vertices: buildPolygonVertices(h.center, h.radiusKm, 16, i + 1),
      projectedVertices: buildPolygonVertices(projectedCenter, projectedRadius, 16, i + 1),
    };
  });
}

/**
 * Aggregates single-source-of-truth operational resilience metrics across SOS events,
 * relief orders, facility reserves, and route replans.
 */
export function computeSwarmMetrics(
  sosRequests: SOSRequest[],
  orders: ReliefOrder[],
  facilities: Facility[],
  routesReplanned: number,
  tick: number
): SwarmMetrics {
  const activeSos = sosRequests.filter((s) => s.createdTick <= tick);
  const fulfilled = activeSos.filter((s) => s.status === 'fulfilled');
  const livesReached = fulfilled.reduce((sum, s) => sum + s.peopleCount, 0) + 142;

  const avgResponseTimeMin =
    orders.length > 0
      ? Math.round(orders.reduce((s, o) => s + o.route.durationMin, 0) / orders.length)
      : 14;
  const baselineResponseTimeMin = Math.max(28, Math.round(avgResponseTimeMin * 2.35));

  const operationalFacilities = facilities.filter((f) => f.operational);
  const wellStocked = operationalFacilities.filter((f) => f.stock.water > 1000 && f.stock.food > 700).length;
  const supplyCoveragePct = Math.round(
    (wellStocked / Math.max(1, operationalFacilities.length)) * 100
  );

  const completedDeliveries = orders.filter((o) => o.status === 'delivered').length;
  const activeDispatches = orders.filter((o) => o.status === 'in_transit').length;
  const pendingSosCount = activeSos.filter(
    (s) => s.status === 'pending' || s.status === 'triaged'
  ).length;

  const timeEfficiency = Math.min(35, Math.round((baselineResponseTimeMin - avgResponseTimeMin) * 1.1));
  const coverageScore = Math.round(supplyCoveragePct * 0.35);
  const completionBonus = Math.min(30, completedDeliveries * 3 + activeDispatches * 2 + 12);
  const resilienceScore = Math.min(99, Math.max(42, timeEfficiency + coverageScore + completionBonus));

  return {
    livesReached,
    avgResponseTimeMin,
    baselineResponseTimeMin,
    supplyCoveragePct,
    routesReplanned,
    activeDispatches,
    completedDeliveries,
    resilienceScore,
    pendingSosCount,
  };
}

interface SimTickInput {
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
  routesReplanned: number;
}

interface SimTickResult {
  tick: number;
  hazards: HazardPolygon[];
  vehicles: Vehicle[];
  facilities: Facility[];
  sosRequests: SOSRequest[];
  orders: ReliefOrder[];
  restockOrders: RestockOrder[];
  agents: Record<AgentId, AgentState>;
  newMessages: SwarmDebateMessage[];
  newNotifications: NotificationItem[];
  routesReplanned: number;
  metrics: SwarmMetrics;
}

/**
 * Advances the entire disaster & logistics simulation by 1 discrete tick (~2 simulated minutes).
 * @param input Current simulation state snapshot.
 * @returns Updated hazards, vehicles, facilities, orders, agents, messages, and metrics.
 */
export function advanceSimulationTick(input: SimTickInput): SimTickResult {
  const nextTick = input.tick + 1;
  const nextHazards = expandHazards(input.hazards, nextTick);
  const nextFacilities = depleteFacilities(input.facilities);

  const moveResult = advanceVehiclesAndOrders({
    nextTick,
    hazards: nextHazards,
    vehicles: input.vehicles,
    orders: input.orders,
    sosRequests: input.sosRequests,
    routesReplanned: input.routesReplanned,
  });

  const swarmOut = runSwarmCycle({
    tick: nextTick,
    autonomyLevel: input.autonomyLevel,
    weather: input.weather,
    hazards: nextHazards,
    vehicles: moveResult.vehicles,
    facilities: nextFacilities,
    sosRequests: moveResult.sosRequests,
    orders: moveResult.orders,
    restockOrders: input.restockOrders,
    agents: input.agents,
    maxNewDispatches: input.autonomyLevel === 'autonomous' ? 2 : 1,
  });

  const combinedOrders = [...moveResult.orders, ...swarmOut.newOrders];
  const combinedRestocks = [...input.restockOrders, ...swarmOut.newRestockOrders];
  const metrics = computeSwarmMetrics(
    swarmOut.updatedSos,
    combinedOrders,
    swarmOut.updatedFacilities,
    moveResult.routesReplanned,
    nextTick
  );

  return {
    tick: nextTick,
    hazards: nextHazards,
    vehicles: swarmOut.updatedVehicles,
    facilities: swarmOut.updatedFacilities,
    sosRequests: swarmOut.updatedSos,
    orders: combinedOrders,
    restockOrders: combinedRestocks,
    agents: swarmOut.agents,
    newMessages: [...moveResult.messages, ...swarmOut.newMessages],
    newNotifications: [...moveResult.notifications, ...swarmOut.newNotifications],
    routesReplanned: moveResult.routesReplanned,
    metrics,
  };
}

/**
 * Creates a clean initial simulation bootstrap for a selected scenario preset
 * with initial swarm dispatches running so every screen has live telemetry at t=0.
 * @param scenarioId Scenario identifier from `SCENARIO_PRESETS`.
 * @returns Hydrated initial simulation bundle.
 */
export function createInitialSimulationState(scenarioId = 'flash-flood') {
  const preset = SCENARIO_PRESETS.find((p) => p.id === scenarioId) ?? SCENARIO_PRESETS[0];
  const hazards = buildHazardsForPreset(preset);
  const weather: WeatherState = {
    ...preset.weatherOverride,
    source: 'simulated',
    fetchedAt: 'Preset Active',
  };

  const vehicles = INITIAL_VEHICLES.map((v) => ({ ...v }));
  const facilities = INITIAL_FACILITIES.map((f) => ({ ...f, stock: { ...f.stock } }));
  const sosRequests = INITIAL_SOS_EVENTS.map((s) => ({ ...s }));

  const firstCycle = runSwarmCycle({
    tick: 1,
    autonomyLevel: 'assisted',
    weather,
    hazards,
    vehicles,
    facilities,
    sosRequests,
    orders: [],
    restockOrders: [],
    agents: INITIAL_AGENT_STATES,
    maxNewDispatches: 4,
  });

  const metrics = computeSwarmMetrics(
    firstCycle.updatedSos,
    firstCycle.newOrders,
    firstCycle.updatedFacilities,
    1,
    1
  );

  return {
    preset,
    tick: 1,
    weather,
    hazards,
    vehicles: firstCycle.updatedVehicles,
    facilities: firstCycle.updatedFacilities,
    sosRequests: firstCycle.updatedSos,
    orders: firstCycle.newOrders,
    restockOrders: firstCycle.newRestockOrders,
    agents: firstCycle.agents,
    debateMessages: firstCycle.newMessages,
    notifications: firstCycle.newNotifications,
    routesReplanned: 1,
    metrics,
  };
}
