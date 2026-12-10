import { ROAD_EDGES, ROAD_NODES } from '@/data/roadNetwork';
import { roadNodeById, runAStar } from '@/lib/astar';
import { HAZARD_BLOCK_SEVERITY, HAZARD_MAP_BLOCK_SEVERITY } from '@/lib/constants';
import { getErrorMessage } from '@/lib/errors';
import { findNearestRoadNode, haversineKm, segmentIntersectsHazard } from '@/lib/geo';
import { getRequiredRoadNode, osrmResponseSchema } from '@/lib/parsers';
import type { HazardPolygon, LatLng, RouteAlternative, RouteResult, VehicleType } from '@/types/swarm';

function buildAerialRoute(from: LatLng, to: LatLng, hazards: HazardPolygon[]): RouteResult {
  const directKm = Math.max(0.5, haversineKm(from, to));
  const hitsHazard = hazards.some((h) => segmentIntersectsHazard(from, to, h, 0));
  const durationMin = Math.max(2, Math.round((directKm / 78) * 60));
  const riskScore = Number((hitsHazard ? 0.24 : 0.05).toFixed(2));
  return {
    pathNodeIds: ['air-origin', 'air-dest'],
    coordinates: [from, to],
    distanceKm: Number(directKm.toFixed(2)),
    durationMin,
    riskScore,
    blockedByHazardIds: [],
    alternativesEvaluated: [
      { label: 'Direct Aerial Corridor', durationMin, distanceKm: Number(directKm.toFixed(2)), riskScore, blocked: false },
    ],
  };
}

/**
 * Computes a hazard-aware safe route using A* on the sector road graph,
 * plus evaluates a baseline direct route for Swarm Debate explainability.
 * @param from Origin `[lat, lng]`.
 * @param to Destination `[lat, lng]`.
 * @param hazards Active hazard polygons.
 * @param vehicleType Vehicle modality (`truck`, `van`, `boat`, `drone`).
 * @returns Route geometry, ETA, risk score, and evaluated alternatives.
 */
export function computeSafeRoute(
  from: LatLng,
  to: LatLng,
  hazards: HazardPolygon[],
  vehicleType: VehicleType = 'truck'
): RouteResult {
  if (vehicleType === 'drone') {
    return buildAerialRoute(from, to, hazards);
  }

  const startNode = findNearestRoadNode(from, ROAD_NODES);
  const goalNode = findNearestRoadNode(to, ROAD_NODES);
  const safePath = runAStar(startNode.id, goalNode.id, hazards, vehicleType, false);
  const directPath = runAStar(startNode.id, goalNode.id, hazards, vehicleType, true);

  const coordinates: LatLng[] = [
    from,
    ...safePath.nodeIds.map((id): LatLng => {
      const n = getRequiredRoadNode(roadNodeById, id);
      return [n.lat, n.lng];
    }),
    to,
  ];

  const alternativesEvaluated: RouteAlternative[] = [];
  if (directPath.blockedHazardIds.length > 0 && directPath.nodeIds.join(',') !== safePath.nodeIds.join(',')) {
    const labelNodes = directPath.nodeIds
      .slice(0, 3)
      .map((id) => roadNodeById.get(id)?.name.split(' ')[0])
      .join(' → ');
    alternativesEvaluated.push({
      label: `Direct Corridor (${labelNodes})`,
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
    blocked: safePath.blockedHazardIds.length > 0 && safePath.riskScore >= HAZARD_BLOCK_SEVERITY,
  });

  return {
    pathNodeIds: safePath.nodeIds,
    coordinates,
    distanceKm: safePath.distanceKm,
    durationMin: safePath.durationMin,
    riskScore: safePath.riskScore,
    blockedByHazardIds: safePath.blockedHazardIds,
    alternativesEvaluated,
  };
}

/**
 * Returns road edges currently blocked or severely degraded by active hazards for map overlays.
 * @param hazards Active hazard polygons.
 * @returns Array of blocked segments with endpoints and hazard names.
 */
export function getBlockedRoadSegments(
  hazards: HazardPolygon[]
): Array<{ id: string; coords: [LatLng, LatLng]; hazardName: string }> {
  const blocked: Array<{ id: string; coords: [LatLng, LatLng]; hazardName: string }> = [];
  for (const edge of ROAD_EDGES) {
    const aNode = getRequiredRoadNode(roadNodeById, edge.from);
    const bNode = getRequiredRoadNode(roadNodeById, edge.to);
    const a: LatLng = [aNode.lat, aNode.lng];
    const b: LatLng = [bNode.lat, bNode.lng];
    for (const h of hazards) {
      if (h.active && h.severity >= HAZARD_MAP_BLOCK_SEVERITY && segmentIntersectsHazard(a, b, h, 0.04)) {
        blocked.push({ id: edge.id, coords: [a, b], hazardName: h.name });
        break;
      }
    }
  }
  return blocked;
}

/**
 * Optional public OSRM API lookup for realistic display geometry when online.
 * @param from Origin `[lat, lng]`.
 * @param to Destination `[lat, lng]`.
 * @returns Array of road geometry coordinates or `null` when offline/unavailable.
 */
export async function fetchOsrmGeometry(from: LatLng, to: LatLng): Promise<LatLng[] | null> {
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${from[1]},${from[0]};${to[1]},${to[0]}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;

    const parsed = osrmResponseSchema.safeParse(await res.json());
    const coords = parsed.success ? parsed.data.routes?.[0]?.geometry.coordinates : undefined;
    if (!coords) return null;
    return coords.map(([lng, lat]): LatLng => [lat, lng]);
  } catch (err: unknown) {
    void getErrorMessage(err, 'OSRM unavailable');
    return null;
  }
}
