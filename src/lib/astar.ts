import { ROAD_EDGES, ROAD_NODES } from '@/data/roadNetwork';
import { HAZARD_BLOCK_SEVERITY } from '@/lib/constants';
import { haversineKm, segmentIntersectsHazard } from '@/lib/geo';
import { getRequiredRoadNode } from '@/lib/parsers';
import type { HazardPolygon, LatLng, RoadEdge, RoadNode, VehicleType } from '@/types/swarm';

/** Lookup map of road nodes indexed by node ID. */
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

interface AStarPathResult {
  nodeIds: string[];
  distanceKm: number;
  durationMin: number;
  riskScore: number;
  blockedHazardIds: string[];
}

function getEdgeHazardRisk(
  a: LatLng,
  b: LatLng,
  hazard: HazardPolygon,
  vehicleType: VehicleType
): number | null {
  if (!hazard.active || !segmentIntersectsHazard(a, b, hazard, 0.05)) return null;
  const isAmphibiousFlood =
    vehicleType === 'boat' && (hazard.type === 'flood' || hazard.type === 'monsoon');
  return isAmphibiousFlood ? hazard.severity * 0.28 : hazard.severity;
}

function evaluateEdgeHazard(
  edge: RoadEdge,
  hazards: HazardPolygon[],
  vehicleType: VehicleType
): { blocked: boolean; penaltyMultiplier: number; risk: number; hazardIds: string[] } {
  const fromNode = getRequiredRoadNode(roadNodeById, edge.from);
  const toNode = getRequiredRoadNode(roadNodeById, edge.to);
  const a: LatLng = [fromNode.lat, fromNode.lng];
  const b: LatLng = [toNode.lat, toNode.lng];

  const hazardIds: string[] = [];
  let maxRisk = 0;

  for (const h of hazards) {
    const edgeRisk = getEdgeHazardRisk(a, b, h, vehicleType);
    if (edgeRisk === null) continue;
    hazardIds.push(h.id);
    maxRisk = Math.max(maxRisk, edgeRisk);
  }

  if (hazardIds.length === 0) {
    return { blocked: false, penaltyMultiplier: 1, risk: 0.06, hazardIds: [] };
  }

  const blocked =
    vehicleType !== 'boat' && vehicleType !== 'drone' && maxRisk >= HAZARD_BLOCK_SEVERITY;
  return { blocked, penaltyMultiplier: blocked ? 80 : 1 + maxRisk * 12, risk: maxRisk, hazardIds };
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
  let step = cameFrom.get(cursor);
  while (step) {
    nodeIds.unshift(step.prev);
    distanceKm += step.edge.distanceKm;
    const info = evaluateEdgeHazard(step.edge, hazards, vehicleType);
    const effectiveSpeed = step.edge.baseSpeedKmh * (info.hazardIds.length ? 0.65 : 1);
    durationMin += (step.edge.distanceKm / effectiveSpeed) * 60;
    maxRisk = Math.max(maxRisk, info.risk);
    for (const hid of info.hazardIds) blockedSet.add(hid);
    cursor = step.prev;
    step = cameFrom.get(cursor);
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

function relaxNeighbor(params: {
  current: string;
  neighbor: Neighbor;
  goalNode: RoadNode;
  hazards: HazardPolygon[];
  vehicleType: VehicleType;
  ignoreHazards: boolean;
  cameFrom: Map<string, { prev: string; edge: RoadEdge }>;
  gScore: Map<string, number>;
  fScore: Map<string, number>;
  openSet: Set<string>;
}): void {
  const { current, neighbor, goalNode, hazards, vehicleType, ignoreHazards } = params;
  const mult = ignoreHazards
    ? 1
    : evaluateEdgeHazard(neighbor.edge, hazards, vehicleType).penaltyMultiplier;
  const tentativeG = (params.gScore.get(current) ?? Infinity) + neighbor.edge.distanceKm * mult;
  if (tentativeG >= (params.gScore.get(neighbor.nodeId) ?? Infinity)) return;

  params.cameFrom.set(neighbor.nodeId, { prev: current, edge: neighbor.edge });
  params.gScore.set(neighbor.nodeId, tentativeG);
  const nObj = getRequiredRoadNode(roadNodeById, neighbor.nodeId);
  const h = haversineKm([nObj.lat, nObj.lng], [goalNode.lat, goalNode.lng]);
  params.fScore.set(neighbor.nodeId, tentativeG + h);
  params.openSet.add(neighbor.nodeId);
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

  const goalNode = getRequiredRoadNode(roadNodeById, goalId);
  const startNode = getRequiredRoadNode(roadNodeById, startId);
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
    for (const neighbor of adjacency.get(current) ?? []) {
      relaxNeighbor({
        current,
        neighbor,
        goalNode,
        hazards,
        vehicleType,
        ignoreHazards,
        cameFrom,
        gScore,
        fScore,
        openSet,
      });
    }
  }

  return { nodeIds: [startId, goalId], distanceKm: 5, durationMin: 15, riskScore: 0.5, blockedHazardIds: [] };
}
