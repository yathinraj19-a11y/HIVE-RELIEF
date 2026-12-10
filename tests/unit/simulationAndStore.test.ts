import { beforeEach, describe, expect, it } from 'vitest';
import { buildPolygonVertices } from '@/lib/geo';
import { advanceSimulationTick, createInitialSimulationState } from '@/lib/simulation';
import { useSwarmStore } from '@/store/useSwarmStore';

describe('Simulation Tick Engine & Zustand Store', () => {
  beforeEach(() => {
    useSwarmStore.getState().loadScenario('flash-flood');
  });

  it('bootstraps a consistent initial state with 32 vehicles, 25 facilities, and 64 SOS', () => {
    const boot = createInitialSimulationState('flash-flood');
    expect(boot.vehicles).toHaveLength(32);
    expect(boot.facilities).toHaveLength(25);
    expect(boot.sosRequests).toHaveLength(64);
    expect(boot.orders.length).toBeGreaterThan(0);
    expect(boot.metrics.resilienceScore).toBeGreaterThanOrEqual(42);
  });

  it('expands hazards, moves en-route vehicles, and completes deliveries across ticks', () => {
    const boot = createInitialSimulationState('flash-flood');
    const initialRadius = boot.hazards[0].radiusKm;

    let simState = {
      tick: boot.tick,
      autonomyLevel: 'autonomous' as const,
      weather: boot.weather,
      hazards: boot.hazards,
      vehicles: boot.vehicles,
      facilities: boot.facilities,
      sosRequests: boot.sosRequests,
      orders: boot.orders,
      restockOrders: boot.restockOrders,
      agents: boot.agents,
      routesReplanned: boot.routesReplanned,
    };

    for (let i = 0; i < 12; i++) {
      const next = advanceSimulationTick(simState);
      simState = {
        ...simState,
        tick: next.tick,
        hazards: next.hazards,
        vehicles: next.vehicles,
        facilities: next.facilities,
        sosRequests: next.sosRequests,
        orders: next.orders,
        restockOrders: next.restockOrders,
        agents: next.agents,
        routesReplanned: next.routesReplanned,
      };
    }

    expect(simState.tick).toBe(13);
    expect(simState.hazards[0].radiusKm).toBeGreaterThan(initialRadius);
    expect(simState.orders.some((o) => o.status === 'delivered')).toBe(true);
  });

  it('auto-reroutes an in-transit vehicle when a hazard expands onto its path', () => {
    const boot = createInitialSimulationState('flash-flood');
    const activeOrder = boot.orders.find((o) => o.status === 'in_transit');
    if (!activeOrder) {
      throw new Error('Expected at least one in_transit order in flash-flood boot state');
    }

    const midpoint =
      activeOrder.route.coordinates[Math.floor(activeOrder.route.coordinates.length / 2)];
    const blockingHazard = {
      id: 'haz-mid-block',
      name: 'Mid-Route Flash Surge',
      type: 'flood' as const,
      severity: 0.92,
      center: midpoint,
      radiusKm: 1.4,
      vertices: buildPolygonVertices(midpoint, 1.4),
      projectedVertices: buildPolygonVertices(midpoint, 1.8),
      growthRateKmPerTick: 0.05,
      driftLatPerTick: 0,
      driftLngPerTick: 0,
      active: true,
      startTick: 0,
    };

    const next = advanceSimulationTick({
      tick: boot.tick,
      autonomyLevel: 'autonomous',
      weather: boot.weather,
      hazards: [...boot.hazards, blockingHazard],
      vehicles: boot.vehicles,
      facilities: boot.facilities,
      sosRequests: boot.sosRequests,
      orders: boot.orders,
      restockOrders: boot.restockOrders,
      agents: boot.agents,
      routesReplanned: 0,
    });

    expect(next.routesReplanned).toBeGreaterThan(0);
    expect(next.newMessages.some((m) => m.category === 'routing')).toBe(true);
  });

  it('supports Time-Machine scrubbing, UI state toggles, approvals, and What-If disruptions', () => {
    const store = useSwarmStore.getState();

    // Playback, speed, autonomy, role, theme, layers, palette, notifications
    store.togglePlay();
    expect(useSwarmStore.getState().isPlaying).toBe(true);
    store.setPlaying(false);
    store.setSpeed(20);
    expect(useSwarmStore.getState().speed).toBe(20);
    store.setAutonomyLevel('autonomous');
    store.setRole('driver');
    store.setTheme('light');
    store.toggleTheme();
    expect(useSwarmStore.getState().theme).toBe('dark');
    store.toggleLayer('hazards');
    store.setLayerVisibility('hazards', true);
    store.setCommandPaletteOpen(true);
    store.setCommandPaletteOpen(false);
    store.markAllNotificationsRead();

    // Explanation drawer
    const firstOrder = useSwarmStore.getState().orders[0];
    store.openExplanation(firstOrder.explanation);
    expect(useSwarmStore.getState().activeExplanation).toBeTruthy();
    store.closeExplanation();
    expect(useSwarmStore.getState().activeExplanation).toBeNull();

    // Step & scrub Time-Machine
    store.stepTick();
    store.stepTick();
    expect(useSwarmStore.getState().tick).toBe(3);
    store.scrubToTick(1);
    expect(useSwarmStore.getState().tick).toBe(1);
    store.scrubToTick(4);
    expect(useSwarmStore.getState().tick).toBeGreaterThanOrEqual(3);

    // Trigger disaster spike + weather source toggle
    const beforeHaz = useSwarmStore.getState().hazards.length;
    store.triggerDisasterSpike();
    expect(useSwarmStore.getState().hazards.length).toBeGreaterThan(beforeHaz);
    store.toggleWeatherSource(false);
    expect(useSwarmStore.getState().useLiveWeather).toBe(false);

    // Approve & reject orders
    const ordA = useSwarmStore.getState().orders[0];
    store.approveOrder(ordA.id);
    if (useSwarmStore.getState().orders[1]) {
      store.rejectOrder(useSwarmStore.getState().orders[1].id);
      expect(useSwarmStore.getState().orders[1].status).toBe('cancelled');
    }

    // Dispatch nearest to pending SOS, submit SOS, sync offline batch, driver check-in
    const pendingSos = useSwarmStore
      .getState()
      .sosRequests.find((s) => s.status === 'pending' || s.status === 'triaged');
    if (pendingSos) {
      expect(store.dispatchNearestToSos(pendingSos.id)).toBeTruthy();
    }

    const syncedCount = store.syncOfflineSosBatch([
      {
        localId: 'off-1',
        citizenName: 'Offline Test',
        phone: '+91 98450 11223',
        lat: 12.96,
        lng: 77.61,
        category: 'water',
        peopleCount: 5,
        vulnerableCount: 1,
        medicalSeverity: 3,
        note: 'Need water',
        language: 'en',
        queuedAt: new Date().toISOString(),
      },
    ]);
    expect(syncedCount).toBe(1);
    store.setOfflineQueueCount(0);

    const vehId = useSwarmStore.getState().vehicles[0].id;
    store.driverCheckIn(vehId, 77, 'Clear road');
    expect(useSwarmStore.getState().vehicles[0].fuelPct).toBe(77);

    // What-If disruptions & URL hydration
    store.dropWhatIfHazard([12.95, 77.6], 'wildfire', 1.5);
    const facId = useSwarmStore.getState().facilities[0].id;
    store.toggleFacilityOperational(facId);
    expect(useSwarmStore.getState().facilities[0].operational).toBe(false);

    store.toggleVehicleOperational(vehId);
    expect(useSwarmStore.getState().vehicles[0].operational).toBe(false);

    store.setDemoState({ active: true, step: 2, label: 'Test Demo' });
    store.hydrateFromUrl(new URLSearchParams('scenario=cyclone-surge&autonomy=autonomous&tick=3'));
    expect(useSwarmStore.getState().scenarioId).toBe('cyclone-surge');
    expect(useSwarmStore.getState().tick).toBe(3);
  });
});
