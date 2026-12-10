import { ROAD_EDGES, ROAD_NODES } from '@/data/roadNetwork';
import {
  HazardPolygon,
  LatLng,
  RoadEdge,
  RouteAlternative,
  RouteResult,
  VehicleType,
} from '@/types/swarm';
import { findNearestRoadNode, haversineKm, segmentIntersectsHazard } from './geo';

const nodeById = new Map(ROAD_NODES.map((n) => [n.id, n]));

interface Neighbor {
  nodeId: string;
  edge: RoadEdge;
}

const adjacency = new Map<string, Neighbor[]>();
for (const node of ROAD_NODES) {
  adjacency.set(node.id, []);
}
for (const edge of ROAD_EDGES) {
  adjacency.get(edge.from)?.push({ nodeId: edge.to, edge });
  adjacency.get(edge.to)?.push({ nodeId: edge.from, edge });
}

function edgeHazardInfo(
  edge: RoadEdge,
  hazards: HazardPolygon[],
  vehicleType: VehicleType
): { blocked: boolean; penaltyMultiplier: number; risk: number; hazardIds: string[] } {
  const fromNode = nodeById.get(edge.from)!;
  const toNode = nodeById.get(edge.to)!;
  const a: LatLng = [fromNode.lat, fromNode.lng];
  const b: LatLng = [toNode.lat, toNode.lng];

  const hazardIds: string[] = [];
  let maxRisk = 0;

  for (const h of hazards) {
    if (!h.active) continue;
    if (segmentIntersectsHazard(a, b, h, 0.05)) {
      hazardIds.push(h.id);
      // Boats handle flood corridors safely with minor slowdowns; land vehicles face severe risk
      if (vehicleType === 'boat' && (h.type === 'flood' || h.type === 'monsoon')) {
        maxRisk = Math.max(maxRisk, h.severity * 0.28);
      } else {
        maxRisk = Math.max(maxRisk, h.severity);
      }
    }
  }

  if (hazardIds.length === 0) {
    return { blocked: false, penaltyMultiplier: 1, risk: 0.06, hazardIds: [] };
  }

  // Hard block road segments intersecting high-severity hazards for trucks/vans
  const blocked = vehicleType !== 'boat' && vehicleType !== 'drone' && maxRisk >= 0.7;
  const penaltyMultiplier = blocked ? 80 : 1 + maxRisk * 12;
  return { blocked, penaltyMultiplier, risk: maxRisk, hazardIds };
}

function runAStar(
  startId: string,
  goalId: string,
  hazards: HazardPolygon[],
  vehicleType: VehicleType,
  ignoreHazards: boolean
): {
  nodeIds: string[];
  distanceKm: number;
  durationMin: number;
  riskScore: number;
  blockedHazardIds: string[];
} {
  if (startId === goalId) {
    return { nodeIds: [startId], distanceKm: 0.4, durationMin: 2, riskScore: 0.05, blockedHazardIds: [] };
  }

  const goalNode = nodeById.get(goalId)!;
  const openSet = new Set<string>([startId]);
  const cameFrom = new Map<string, { prev: string; edge: RoadEdge }>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const fScore = new Map<string, number>([
    [
      startId,
      haversineKm(
        [nodeById.get(startId)!.lat, nodeById.get(startId)!.lng],
        [goalNode.lat, goalNode.lng]
      ),
    ],
  ]);

  while (openSet.size > 0) {
    let current = '';
    let lowestF = Infinity;
    for (const id of openSet) {
      const f = fScore.get(id) ?? Infinity;
      if (f < lowestF) {
        lowestF = f;
        current = id;
      }
    }

    if (current === goalId) {
      const nodeIds: string[] = [current];
      let distanceKm = 0;
      let durationMin = 0;
      let maxRisk = 0.06;
      const blockedSet = new Set<string>();

      let cursor = current;
      while (cameFrom.has(cursor)) {
        const step = cameFrom.get(cursor)!;
        nodeIds.unshift(step.prev);
        distanceKm += step.edge.distanceKm;
        const info = edgeHazardInfo(step.edge, hazards, vehicleType);
        const effectiveSpeed = step.edge.baseSpeedKmh * (info.hazardIds.length ? 0.65 : 1);
        durationMin += (step.edge.distanceKm / effectiveSpeed) * 60;
        maxRisk = Math.max(maxRisk, info.risk);
        for (const hid of info.hazardIds) blockedSet.add(hid);
        cursor = step.prev;
      }

      return {
        nodeIds,
        distanceKm: Number(distanceKm.toFixed(2)),
        durationMin: Math.max(3, Math.round(durationMin)),
        riskScore: Number(Math.min(0.98, maxRisk).toFixed(2)),
        blockedHazardIds: Array.from(blockedSet),
      };
    }

    openSet.delete(current);
    const neighbors = adjacency.get(current) ?? [];

    for (const { nodeId, edge } of neighbors) {
      const info = ignoreHazards
        ? { penaltyMultiplier: 1 }
        : edgeHazardInfo(edge, hazards, vehicleType);
      const cost = edge.distanceKm * info.penaltyMultiplier;
      const tentativeG = (gScore.get(current) ?? Infinity) + cost;

      if (tentativeG < (gScore.get(nodeId) ?? Infinity)) {
        cameFrom.set(nodeId, { prev: current, edge });
        gScore.set(nodeId, tentativeG);
        const nObj = nodeById.get(nodeId)!;
        const h = haversineKm([nObj.lat, nObj.lng], [goalNode.lat, goalNode.lng]);
        fScore.set(nodeId, tentativeG + h);
        openSet.add(nodeId);
      }
    }
  }

  return {
    nodeIds: [startId, goalId],
    distanceKm: 5,
    durationMin: 15,
    riskScore: 0.5,
    blockedHazardIds: [],
  };
}

/**
 * Computes hazard-aware safe route using A* on the sector road graph,
 * plus evaluates baseline direct route as an alternative for Swarm Debate explainability.
 */
export function computeSafeRoute(
  from: LatLng,
  to: LatLng,
  hazards: HazardPolygon[],
  vehicleType: VehicleType = 'truck'
): RouteResult {
  if (vehicleType === 'drone') {
    const directKm = Math.max(0.5, haversineKm(from, to));
    const hitsHazard = hazards.some((h) => segmentIntersectsHazard(from, to, h, 0));
    const windPenalty = hitsHazard ? 0.24 : 0.05;
    return {
      pathNodeIds: ['air-origin', 'air-dest'],
      coordinates: [from, to],
      distanceKm: Number(directKm.toFixed(2)),
      durationMin: Math.max(2, Math.round((directKm / 78) * 60)),
      riskScore: Number(windPenalty.toFixed(2)),
      blockedByHazardIds: [],
      alternativesEvaluated: [
        {
          label: 'Direct Aerial Corridor',
          durationMin: Math.max(2, Math.round((directKm / 78) * 60)),
          distanceKm: Number(directKm.toFixed(2)),
          riskScore: Number(windPenalty.toFixed(2)),
          blocked: false,
        },
      ],
    };
  }

  const startNode = findNearestRoadNode(from, ROAD_NODES);
  const goalNode = findNearestRoadNode(to, ROAD_NODES);

  const safePath = runAStar(startNode.id, goalNode.id, hazards, vehicleType, false);
  const directPath = runAStar(startNode.id, goalNode.id, hazards, vehicleType, true);

  const coords: LatLng[] = [
    from,
    ...safePath.nodeIds.map((id) => {
      const n = nodeById.get(id)!;
      return [n.lat, n.lng] as LatLng;
    }),
    to,
  ];

  const alternativesEvaluated: RouteAlternative[] = [];
  if (directPath.blockedHazardIds.length > 0 && directPath.nodeIds.join(',') !== safePath.nodeIds.join(',')) {
    alternativesEvaluated.push({
      label: `Direct Corridor (${directPath.nodeIds.slice(0, 3).map((id) => nodeById.get(id)?.name.split(' ')[0]).join(' → ')})`,
      durationMin: directPath.durationMin,
      distanceKm: directPath.distanceKm,
      riskScore: directPath.riskScore,
      blocked: true,
    });
  }

  alternativesEvaluated.push({
    label: `Swarm Safe Route (${safePath.nodeIds.length} waypoints)`,
    durationMin: safePath.durationMin,
    distanceKm: safePath.distanceKm,
    riskScore: safePath.riskScore,
    blocked: safePath.blockedHazardIds.length > 0 && safePath.riskScore >= 0.7,
  });

  return {
    pathNodeIds: safePath.nodeIds,
    coordinates: coords,
    distanceKm: safePath.distanceKm,
    durationMin: safePath.durationMin,
    riskScore: safePath.riskScore,
    blockedByHazardIds: safePath.blockedHazardIds,
    alternativesEvaluated,
  };
}

/**
 * Returns road edges currently blocked or severely degraded by active hazards for map rendering.
 */
export function getBlockedRoadSegments(
  hazards: HazardPolygon[]
): Array<{ id: string; coords: [LatLng, LatLng]; hazardName: string }> {
  const blocked: Array<{ id: string; coords: [LatLng, LatLng]; hazardName: string }> = [];
  for (const edge of ROAD_EDGES) {
    const aNode = nodeById.get(edge.from)!;
    const bNode = nodeById.get(edge.to)!;
    const a: LatLng = [aNode.lat, aNode.lng];
    const b: LatLng = [bNode.lat, bNode.lng];
    for (const h of hazards) {
      if (h.active && h.severity >= 0.65 && segmentIntersectsHazard(a, b, h, 0.04)) {
        blocked.push({
          id: edge.id,
          coords: [a, b],
          hazardName: h.name,
        });
        break;
      }
    }
  }
  return blocked;
}

/**
 * Optional public OSRM API lookup for realistic display geometry when online.
 */
export async function fetchOsrmGeometry(from: LatLng, to: LatLng): Promise<LatLng[] | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    const coords = data?.routes?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coords)) return null;
    return coords.map(([lng, lat]: [number, number]) => [lat, lng]);
  } catch {
    return null;
  }
}

