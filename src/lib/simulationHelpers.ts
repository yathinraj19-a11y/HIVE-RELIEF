import { formatSimulationTime } from '@/lib/agents/clock';
import { HAZARD_REROUTE_SEVERITY } from '@/lib/constants';
import { buildPolygonVertices, haversineKm, segmentIntersectsHazard } from '@/lib/geo';
import { SUPPLY_KEYS } from '@/lib/parsers';
import { computeSafeRoute } from '@/lib/routing';
import type {
  Facility,
  HazardPolygon,
  LatLng,
  NotificationItem,
  ReliefOrder,
  SOSRequest,
  SwarmDebateMessage,
  Vehicle,
} from '@/types/swarm';

/**
 * Expands and drifts active hazard polygons along with their T+25m forecast boundaries.
 */
export function expandHazards(hazards: HazardPolygon[], nextTick: number): HazardPolygon[] {
  return hazards.map((h, idx) => {
    const active = h.active || nextTick >= h.startTick;
    if (!active) return h;
    const radiusKm = Math.min(4.2, h.radiusKm + h.growthRateKmPerTick);
    const center: LatLng = [h.center[0] + h.driftLatPerTick, h.center[1] + h.driftLngPerTick];
    const projCenter: LatLng = [center[0] + h.driftLatPerTick * 8, center[1] + h.driftLngPerTick * 8];
    const projRadius = Math.min(4.8, radiusKm + h.growthRateKmPerTick * 8);
    return {
      ...h,
      active,
      radiusKm: Number(radiusKm.toFixed(3)),
      center,
      vertices: buildPolygonVertices(center, radiusKm, 16, idx + 1),
      projectedVertices: buildPolygonVertices(projCenter, projRadius, 16, idx + 1),
    };
  });
}

/**
 * Applies per-tick commodity burn to operational shelters and hospitals.
 */
export function depleteFacilities(facilities: Facility[]): Facility[] {
  return facilities.map((f) => {
    if (!f.operational || (f.kind !== 'shelter' && f.kind !== 'hospital')) return f;
    const nextStock = { ...f.stock };
    for (const k of SUPPLY_KEYS) {
      const burnPerTick = f.dailyBurn[k] / 720;
      nextStock[k] = Math.max(0, Math.round((nextStock[k] - burnPerTick) * 10) / 10);
    }
    return { ...f, stock: nextStock };
  });
}

function remainingRouteBlocked(waypoints: LatLng[], routeIndex: number, hazards: HazardPolygon[]): boolean {
  const remaining = waypoints.slice(routeIndex);
  for (let i = 0; i < remaining.length - 1; i++) {
    const hit = hazards.some(
      (h) => h.active && h.severity >= HAZARD_REROUTE_SEVERITY && segmentIntersectsHazard(remaining[i], remaining[i + 1], h, 0.02)
    );
    if (hit) return true;
  }
  return false;
}

function stepAlongWaypoints(v: Vehicle): { pos: LatLng; wpIdx: number; arrived: boolean } {
  const stepKm = (v.speedKmh / 60) * 2.2;
  let curPos: LatLng = [v.lat, v.lng];
  let wpIdx = v.routeIndex;
  let remainingStep = stepKm;

  while (wpIdx < v.routeWaypoints.length - 1 && remainingStep > 0) {
    const target = v.routeWaypoints[wpIdx + 1];
    const dist = haversineKm(curPos, target);
    if (dist <= remainingStep) {
      curPos = target;
      remainingStep -= dist;
      wpIdx++;
    } else {
      const ratio = remainingStep / Math.max(0.001, dist);
      curPos = [
        Number((curPos[0] + (target[0] - curPos[0]) * ratio).toFixed(5)),
        Number((curPos[1] + (target[1] - curPos[1]) * ratio).toFixed(5)),
      ];
      remainingStep = 0;
    }
  }
  return { pos: curPos, wpIdx, arrived: wpIdx >= v.routeWaypoints.length - 1 };
}

function tryRerouteVehicle(params: {
  v: Vehicle;
  order: ReliefOrder;
  orderIdx: number;
  nextTick: number;
  hazards: HazardPolygon[];
  nextOrders: ReliefOrder[];
  messages: SwarmDebateMessage[];
}): Vehicle | null {
  const { v, order, orderIdx, nextTick, hazards, nextOrders, messages } = params;
  if (v.type === 'drone' || !remainingRouteBlocked(v.routeWaypoints, v.routeIndex, hazards)) return null;
  const rerouted = computeSafeRoute([v.lat, v.lng], [order.toLat, order.toLng], hazards, v.type);
  if (rerouted.coordinates.length < 2) return null;

  nextOrders[orderIdx] = { ...order, route: rerouted, riskScore: rerouted.riskScore };
  messages.push({
    id: `msg-reroute-${nextTick}-${v.id}`,
    tick: nextTick,
    timestamp: formatSimulationTime(nextTick),
    fromAgent: 'route',
    toAgent: 'orchestrator',
    severity: 'warning',
    category: 'routing',
    message: `Route Safety → Orchestrator: Hazard expanded onto ${v.callsign} corridor! Auto-rerouted ${order.id} (new ETA ${rerouted.durationMin} min, risk ${rerouted.riskScore.toFixed(2)}).`,
  });
  return { ...v, routeWaypoints: rerouted.coordinates, routeIndex: 0, etaMinutes: rerouted.durationMin };
}

function completeVehicleArrival(params: {
  v: Vehicle;
  pos: LatLng;
  order: ReliefOrder;
  orderIdx: number;
  nextTick: number;
  nextOrders: ReliefOrder[];
  nextSos: SOSRequest[];
  notifications: NotificationItem[];
}): { vehicle: Vehicle; sosRequests: SOSRequest[] } {
  const { v, pos, order, orderIdx, nextTick, nextOrders, nextSos, notifications } = params;
  nextOrders[orderIdx] = { ...order, status: 'delivered', deliveredTick: nextTick };
  const updatedSos = nextSos.map((s) => (order.sosIds.includes(s.id) ? { ...s, status: 'fulfilled' as const } : s));
  notifications.push({
    id: `notif-del-${nextTick}-${order.id}`,
    title: 'Relief Delivery Completed',
    message: `${v.callsign} delivered supplies to ${order.toLabel}.`,
    severity: 'success',
    tick: nextTick,
    timestamp: formatSimulationTime(nextTick),
    read: false,
  });
  return {
    sosRequests: updatedSos,
    vehicle: {
      ...v, lat: pos[0], lng: pos[1], status: 'available', assignedOrderId: null, routeWaypoints: [],
      routeIndex: 0, etaMinutes: 0, cargoLoadKg: 0, cargoManifest: {},
      fuelPct: Math.max(15, Number((v.fuelPct - 1.4).toFixed(1))), lastCheckInTick: nextTick,
    },
  };
}

/**
 * Advances all en-route vehicles, detects expanding hazard intersections for auto-rerouting,
 * and marks completed deliveries and fulfilled SOS beacons.
 */
export function advanceVehiclesAndOrders(params: {
  nextTick: number;
  hazards: HazardPolygon[];
  vehicles: Vehicle[];
  orders: ReliefOrder[];
  sosRequests: SOSRequest[];
  routesReplanned: number;
}): {
  vehicles: Vehicle[];
  orders: ReliefOrder[];
  sosRequests: SOSRequest[];
  routesReplanned: number;
  messages: SwarmDebateMessage[];
  notifications: NotificationItem[];
} {
  const { nextTick, hazards } = params;
  const nextOrders = params.orders.map((o) => ({ ...o }));
  let nextSos = params.sosRequests.map((s) => ({ ...s }));
  let routesReplanned = params.routesReplanned;
  const messages: SwarmDebateMessage[] = [];
  const notifications: NotificationItem[] = [];

  const nextVehicles: Vehicle[] = params.vehicles.map((v): Vehicle => {
    if (v.status !== 'en_route' || v.routeWaypoints.length < 2) return v;
    const orderIdx = nextOrders.findIndex((o) => o.id === v.assignedOrderId);
    const order = orderIdx >= 0 ? nextOrders[orderIdx] : undefined;

    if (order) {
      const reroutedVeh = tryRerouteVehicle({ v, order, orderIdx, nextTick, hazards, nextOrders, messages });
      if (reroutedVeh) {
        routesReplanned++;
        return reroutedVeh;
      }
    }

    const { pos, wpIdx, arrived } = stepAlongWaypoints(v);
    if (arrived && order) {
      const done = completeVehicleArrival({ v, pos, order, orderIdx, nextTick, nextOrders, nextSos, notifications });
      nextSos = done.sosRequests;
      return done.vehicle;
    }

    return {
      ...v, lat: pos[0], lng: pos[1], routeIndex: wpIdx, etaMinutes: Math.max(1, v.etaMinutes - 2),
      fuelPct: Math.max(12, Number((v.fuelPct - 0.8).toFixed(1))), lastCheckInTick: nextTick,
    };
  });

  return { vehicles: nextVehicles, orders: nextOrders, sosRequests: nextSos, routesReplanned, messages, notifications };
}
