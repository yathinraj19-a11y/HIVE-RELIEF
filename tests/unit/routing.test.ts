import { describe, expect, it } from 'vitest';
import { buildPolygonVertices } from '@/lib/geo';
import { computeSafeRoute, getBlockedRoadSegments } from '@/lib/routing';
import type { HazardPolygon, LatLng } from '@/types/swarm';

function makeHazard(center: LatLng, radiusKm: number, severity = 0.9): HazardPolygon {
  return {
    id: 'haz-test-1',
    name: 'Test Flood Cell',
    type: 'flood',
    severity,
    center,
    radiusKm,
    vertices: buildPolygonVertices(center, radiusKm),
    projectedVertices: buildPolygonVertices(center, radiusKm + 0.5),
    growthRateKmPerTick: 0.08,
    driftLatPerTick: 0,
    driftLngPerTick: 0,
    active: true,
    startTick: 0,
  };
}

describe('Hazard-Aware A* Route Finding', () => {
  const origin: LatLng = [12.978, 77.64]; // Indiranagar
  const dest: LatLng = [12.911, 77.684]; // Sarjapur

  it('computes a valid safe route with coordinates and positive metrics when clear', () => {
    const route = computeSafeRoute(origin, dest, [], 'truck');
    expect(route.coordinates.length).toBeGreaterThanOrEqual(3);
    expect(route.distanceKm).toBeGreaterThan(0);
    expect(route.durationMin).toBeGreaterThanOrEqual(3);
    expect(route.riskScore).toBeLessThan(0.2);
    expect(route.blockedByHazardIds).toHaveLength(0);
  });

  it('reroutes trucks around an active severe flood hazard and records blocked direct corridor', () => {
    // Place severe flood right over Marathahalli / Bellandur corridor
    const hazard = makeHazard([12.954, 77.668], 2.2, 0.92);
    const route = computeSafeRoute(origin, dest, [hazard], 'truck');

    expect(route.coordinates.length).toBeGreaterThan(2);
    const blockedAlt = route.alternativesEvaluated.find((a) => a.blocked);
    expect(blockedAlt).toBeDefined();
    expect(route.riskScore).toBeLessThan(0.7);
  });

  it('allows amphibious boats to cross flood corridors with reduced risk penalty', () => {
    const hazard = makeHazard([12.927, 77.676], 1.6, 0.88);
    const boatRoute = computeSafeRoute([12.956, 77.701], dest, [hazard], 'boat');
    expect(boatRoute.riskScore).toBeLessThan(0.35);
    expect(boatRoute.coordinates.length).toBeGreaterThanOrEqual(2);
  });

  it('computes direct aerial corridors for medical drones', () => {
    const hazard = makeHazard([12.95, 77.65], 1.5, 0.9);
    const droneRoute = computeSafeRoute(origin, dest, [hazard], 'drone');
    expect(droneRoute.pathNodeIds).toEqual(['air-origin', 'air-dest']);
    expect(droneRoute.coordinates).toEqual([origin, dest]);
    expect(droneRoute.riskScore).toBeLessThanOrEqual(0.25);
  });

  it('identifies blocked road segments intersecting severe hazards', () => {
    const hazard = makeHazard([12.927, 77.676], 2.0, 0.85);
    const blocked = getBlockedRoadSegments([hazard]);
    expect(blocked.length).toBeGreaterThan(0);
    expect(blocked[0].hazardName).toBe('Test Flood Cell');
  });
});

