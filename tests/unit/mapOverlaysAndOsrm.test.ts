import { describe, expect, it, vi } from 'vitest';
import L from 'leaflet';
import { INITIAL_FACILITIES } from '@/data/facilities';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import { INITIAL_VEHICLES } from '@/data/vehicles';
import { fetchOsrmGeometry } from '@/lib/routing';
import { createInitialSimulationState } from '@/lib/simulation';
import { renderSwarmMapOverlays } from '@/lib/mapOverlays';

describe('Map Overlays & Optional OSRM Geometry Lookup', () => {
  it('renders enabled map overlay layers without throwing', () => {
    const boot = createInitialSimulationState(SCENARIO_PRESETS[0].id);
    const group = L.layerGroup();
    const clearSpy = vi.spyOn(group, 'clearLayers');

    renderSwarmMapOverlays({
      group,
      layers: {
        hazards: true,
        vehicles: true,
        depots: true,
        shelters: true,
        sos: true,
        routes: true,
        blockedRoads: true,
      },
      hazards: boot.hazards,
      orders: boot.orders,
      facilities: INITIAL_FACILITIES,
      sosRequests: boot.sosRequests,
      vehicles: INITIAL_VEHICLES.map((v, i) =>
        i === 0 ? { ...v, status: 'en_route', etaMinutes: 9 } : v
      ),
      tick: boot.tick,
    });

    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(group.getLayers().length).toBeGreaterThan(20);
  });

  it('parses OSRM route coordinates when online and returns null on network error', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        routes: [{ geometry: { coordinates: [[77.59, 12.97], [77.62, 12.94]] } }],
      }),
    });

    const coords = await fetchOsrmGeometry([12.97, 77.59], [12.94, 77.62]);
    expect(coords).toEqual([
      [12.97, 77.59],
      [12.94, 77.62],
    ]);

    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Offline'));
    const failed = await fetchOsrmGeometry([12.97, 77.59], [12.94, 77.62]);
    expect(failed).toBeNull();

    globalThis.fetch = originalFetch;
  });
});

