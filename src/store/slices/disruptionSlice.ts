import type { StateCreator } from 'zustand';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import { MAX_DEBATE_MESSAGES } from '@/lib/constants';
import { buildPolygonVertices } from '@/lib/geo';
import { fetchOpenMeteoWeather } from '@/lib/weather';
import type { SwarmStoreState } from '@/store/storeTypes';
import type { HazardPolygon, LatLng, SwarmDebateMessage } from '@/types/swarm';

type DisruptionKeys =
  | 'loadLiveWeather'
  | 'toggleWeatherSource'
  | 'triggerDisasterSpike'
  | 'dropWhatIfHazard'
  | 'toggleFacilityOperational'
  | 'toggleVehicleOperational';

/**
 * Zustand slice handling Open-Meteo weather toggles, disaster escalation triggers,
 * and What-If Simulator hazard/resource disruptions.
 */
export const createDisruptionSlice: StateCreator<
  SwarmStoreState,
  [],
  [],
  Pick<SwarmStoreState, DisruptionKeys>
> = (set, get) => ({
  loadLiveWeather: async () => {
    const live = await fetchOpenMeteoWeather();
    if (live) {
      set((s) => ({ liveWeatherCache: live, weather: s.useLiveWeather ? live : s.weather }));
    }
  },

  toggleWeatherSource: (useLive) => {
    const s = get();
    const preset = SCENARIO_PRESETS.find((p) => p.id === s.scenarioId) ?? SCENARIO_PRESETS[0];
    if (useLive && s.liveWeatherCache) {
      set({ useLiveWeather: true, weather: s.liveWeatherCache });
    } else if (useLive && !s.liveWeatherCache) {
      set({ useLiveWeather: true });
      get().loadLiveWeather();
    } else {
      set({
        useLiveWeather: false,
        weather: { ...preset.weatherOverride, source: 'simulated', fetchedAt: 'Disaster Override' },
      });
    }
  },

  triggerDisasterSpike: () => {
    const s = get();
    const center: LatLng = [12.963, 77.605];
    const newHazard: HazardPolygon = {
      id: `haz-spike-${s.tick}`,
      name: `Flash Surge Cell T+${s.tick * 2}`,
      type: s.hazards[0]?.type ?? 'flood',
      severity: 0.89,
      center,
      radiusKm: 1.4,
      vertices: buildPolygonVertices(center, 1.4, 16, s.tick + 7),
      projectedVertices: buildPolygonVertices([center[0] + 0.004, center[1] - 0.004], 2.0, 16, s.tick + 7),
      growthRateKmPerTick: 0.08,
      driftLatPerTick: 0.0005,
      driftLngPerTick: -0.0005,
      active: true,
      startTick: s.tick,
    };

    const nextSos = s.sosRequests.map((sos, idx) =>
      sos.createdTick > s.tick && idx % 7 === 0 ? { ...sos, createdTick: s.tick } : sos
    );
    const spikeMsg: SwarmDebateMessage = {
      id: `msg-spike-${Date.now()}`,
      tick: s.tick,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fromAgent: 'weather',
      toAgent: 'orchestrator',
      severity: 'critical',
      category: 'hazard',
      message: `Weather Sentinel → All Agents: DISASTER ESCALATION! New ${newHazard.name} detected (severity 89%). Triggering immediate route audit and SOS retriage.`,
    };

    set({
      hazards: [...s.hazards, newHazard],
      sosRequests: nextSos,
      debateMessages: [...s.debateMessages, spikeMsg].slice(-MAX_DEBATE_MESSAGES),
    });
    get().addNotification({
      title: 'Disaster Escalation Triggered',
      message: `${newHazard.name} injected. Swarm agents are re-planning corridors.`,
      severity: 'critical',
    });
    get().stepTick();
  },

  dropWhatIfHazard: (center, type, radiusKm) => {
    const s = get();
    const newHazard: HazardPolygon = {
      id: `haz-whatif-${Date.now()}`,
      name: `What-If ${type.toUpperCase()} Zone`,
      type,
      severity: 0.86,
      center,
      radiusKm,
      vertices: buildPolygonVertices(center, radiusKm, 16, s.hazards.length + 3),
      projectedVertices: buildPolygonVertices(center, radiusKm + 0.5, 16, s.hazards.length + 3),
      growthRateKmPerTick: 0.05,
      driftLatPerTick: 0,
      driftLngPerTick: 0,
      active: true,
      startTick: s.tick,
    };
    set({ hazards: [...s.hazards, newHazard] });
    get().stepTick();
  },

  toggleFacilityOperational: (facilityId) => {
    set((s) => ({
      facilities: s.facilities.map((f) => (f.id === facilityId ? { ...f, operational: !f.operational } : f)),
    }));
    get().stepTick();
  },

  toggleVehicleOperational: (vehicleId) => {
    set((s) => ({
      vehicles: s.vehicles.map((v) =>
        v.id === vehicleId ? { ...v, operational: !v.operational, status: v.operational ? 'blocked' : 'available' } : v
      ),
    }));
    get().stepTick();
  },
});

