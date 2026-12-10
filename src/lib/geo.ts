import { EARTH_RADIUS_KM, KM_PER_DEG_LAT } from '@/lib/constants';
import type { HazardPolygon, LatLng, RoadNode } from '@/types/swarm';

/**
 * Computes the great-circle distance in kilometers between two geographic coordinates.
 * @param a Origin `[lat, lng]` coordinate.
 * @param b Destination `[lat, lng]` coordinate.
 * @returns Distance in kilometers.
 */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLng = ((b[1] - a[1]) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const q =
    s1 * s1 +
    Math.cos((a[0] * Math.PI) / 180) *
      Math.cos((b[0] * Math.PI) / 180) *
      s2 *
      s2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(q));
}

/**
 * Converts a radius in kilometers around a center coordinate into an organic polygon ring.
 * @param center Polygon center `[lat, lng]`.
 * @param radiusKm Mean radius in kilometers.
 * @param points Number of polygon vertices.
 * @param seedOffset Deterministic seed offset for natural boundary variation.
 * @returns Array of `[lat, lng]` vertices.
 */
export function buildPolygonVertices(
  center: LatLng,
  radiusKm: number,
  points = 14,
  seedOffset = 1
): LatLng[] {
  const vertices: LatLng[] = [];
  const latDegPerKm = 1 / KM_PER_DEG_LAT;
  const lngDegPerKm = 1 / (KM_PER_DEG_LAT * Math.cos((center[0] * Math.PI) / 180));

  for (let i = 0; i < points; i++) {
    const angle = (i / points) * Math.PI * 2;
    const wobble = 0.84 + 0.26 * Math.sin(angle * 3 + seedOffset * 1.7);
    const r = radiusKm * wobble;
    vertices.push([
      Number((center[0] + Math.sin(angle) * r * latDegPerKm).toFixed(5)),
      Number((center[1] + Math.cos(angle) * r * lngDegPerKm).toFixed(5)),
    ]);
  }
  return vertices;
}

/**
 * Checks whether a coordinate lies within an active hazard's radius plus an optional safety margin.
 * @param point Target `[lat, lng]`.
 * @param hazard Hazard polygon descriptor.
 * @param marginKm Extra safety buffer in kilometers.
 * @returns True if point is inside or within the hazard margin.
 */
export function pointNearHazard(point: LatLng, hazard: HazardPolygon, marginKm = 0): boolean {
  if (!hazard.active) return false;
  return haversineKm(point, hazard.center) <= hazard.radiusKm + marginKm;
}

/**
 * Samples along a line segment to determine whether it intersects an active hazard polygon.
 * @param a Segment start `[lat, lng]`.
 * @param b Segment end `[lat, lng]`.
 * @param hazard Active hazard descriptor.
 * @param marginKm Safety buffer in kilometers.
 * @returns True if any sampled point along the segment intersects the hazard.
 */
export function segmentIntersectsHazard(
  a: LatLng,
  b: LatLng,
  hazard: HazardPolygon,
  marginKm = 0.08
): boolean {
  if (!hazard.active) return false;
  const samples = 6;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt: LatLng = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (haversineKm(pt, hazard.center) <= hazard.radiusKm + marginKm) {
      return true;
    }
  }
  return false;
}

/**
 * Finds the nearest road-graph node to an arbitrary coordinate.
 * @param point Target `[lat, lng]`.
 * @param nodes Road network nodes.
 * @returns Closest `RoadNode`.
 */
export function findNearestRoadNode(point: LatLng, nodes: RoadNode[]): RoadNode {
  let best = nodes[0];
  let bestDist = Infinity;
  for (const n of nodes) {
    const d = haversineKm(point, [n.lat, n.lng]);
    if (d < bestDist) {
      bestDist = d;
      best = n;
    }
  }
  return best;
}
