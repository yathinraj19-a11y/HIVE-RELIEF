import { ROAD_EDGES, ROAD_NODES } from '@/data/roadNetwork';
import { HAZARD_BLOCK_SEVERITY } from '@/lib/constants';
import { haversineKm, segmentIntersectsHazard } from '@/lib/geo';
import { HazardPolygon, LatLng, RoadEdge, RoadNode, VehicleType } from '@/types/swarm';

export const roadNodeById = new Map<string, RoadNode>(ROAD_NODES.map((n) => [n.id, n]));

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

export interface AStarPathResult {
  nodeIds: string[];
  distanceKm: number;
  durationMin: number;
  riskScore: number;
  blockedHazardIds: string[];
}

/**
 * Evaluates hazard exposure, speed penalty, and passability for a single road edge.
 */
export function evaluateEdgeHazard(
  edge: RoadEdge,
  hazards: HazardPolygon[],
  vehicleType: VehicleType
): { blocked: boolean; penaltyMultiplier: number; risk: number; hazardIds: string[] } {
  const fromNode = roadNodeById.get(edge.from)!;
  const toNode = roadNodeById.get(edge.to)!;
  const a: LatLng = [fromNode.lat, fromNode.lng];
  const b: LatLng = [toNode.lat, toNode.lng];

  const hazardIds: string[] = [];
  let maxRisk = 0;

  for (const h of hazards) {
    if (!h.active || !segmentIntersectsHazard(a, b, h, 0.05)) continue;
    hazardIds.push(h.id);
    const isAmphibiousFlood =
      vehicleType === 'boat' && (h.type === 'flood' || h.type === 'monsoon');
    maxRisk = Math.max(maxRisk, isAmphibiousFlood ? h.severity * 0.28 : h.severity);
  }

  if (hazardIds.length === 0) {
    return { blocked: false, penaltyMultiplier: 1, risk: 0.06, hazardIds: [] };
  }

  const blocked =
    vehicleType !== 'boat' && vehicleType !== 'drone' && maxRisk >= HAZARD_BLOCK_SEVERITY;
  const penaltyMultiplier = blocked ? 80 : 1 + maxRisk * 12;
  return { blocked, penaltyMultiplier, risk: maxRisk, hazardIds };
}

function reconstructAStarPath(
  goalId: string,
  cameFrom: Map<string, { prev: string; edge: RoadEdge }>,
  hazards: HazardPolygon[],
  vehicleType: VehicleType
): AStarPathResult {
  const nodeIds: string[] = [goalId];
  let distanceKm = 0;
  let durationMin = 0;
  let maxRisk = 0.06;
  const blockedSet = new Set<string>();

  let cursor = goalId;
  while (cameFrom.has(cursor)) {
    const step = cameFrom.get(cursor)!;
    nodeIds.unshift(step.prev);
    distanceKm += step.edge.distanceKm;
    const info = evaluateEdgeHazard(step.edge, hazards, vehicleType);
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

function pickLowestF(openSet: Set<string>, fScore: Map<string, number>): string {
  let bestId = '';
  let lowest = Infinity;
  for (const id of openSet) {
    const f = fScore.get(id) ?? Infinity;
    if (f < lowest) {
      lowest = f;
      bestId = id;
    }
  }
  return bestId;
}

/**
 * Runs hazard-penalized A* pathfinding across the road network graph.
 */
export function runAStar(
  startId: string,
  goalId: string,
  hazards: HazardPolygon[],
  vehicleType: VehicleType,
  ignoreHazards: boolean
): AStarPathResult {
  if (startId === goalId) {
    return { nodeIds: [startId], distanceKm: 0.4, durationMin: 2, riskScore: 0.05, blockedHazardIds: [] };
  }

  const goalNode = roadNodeById.get(goalId)!;
  const startNode = roadNodeById.get(startId)!;
  const openSet = new Set<string>([startId]);
  const cameFrom = new Map<string, { prev: string; edge: RoadEdge }>();
  const gScore = new Map<string, number>([[startId, 0]]);
  const fScore = new Map<string, number>([
    [startId, haversineKm([startNode.lat, startNode.lng], [goalNode.lat, goalNode.lng])],
  ]);

  while (openSet.size > 0) {
    const current = pickLowestF(openSet, fScore);
    if (current === goalId) {
      return reconstructAStarPath(goalId, cameFrom, hazards, vehicleType);
    }

    openSet.delete(current);
    for (const { nodeId, edge } of adjacency.get(current) ?? []) {
      const mult = ignoreHazards ? 1 : evaluateEdgeHazard(edge, hazards, vehicleType).penaltyMultiplier;
      const tentativeG = (gScore.get(current) ?? Infinity) + edge.distanceKm * mult;
      if (tentativeG >= (gScore.get(nodeId) ?? Infinity)) continue;

      cameFrom.set(nodeId, { prev: current, edge });
      gScore.set(nodeId, tentativeG);
      const nObj = roadNodeById.get(nodeId)!;
      fScore.set(nodeId, tentativeG + haversineKm([nObj.lat, nObj.lng], [goalNode.lat, goalNode.lng]));
      openSet.add(nodeId);
    }
  }

  return { nodeIds: [startId, goalId], distanceKm: 5, durationMin: 15, riskScore: 0.5, blockedHazardIds: [] };
}

