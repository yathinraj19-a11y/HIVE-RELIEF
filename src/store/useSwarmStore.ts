import { create } from 'zustand';
import { createInitialSimulationState } from '@/lib/simulation';
import { createDispatchSlice } from '@/store/slices/dispatchSlice';
import { createDisruptionSlice } from '@/store/slices/disruptionSlice';
import { createUiAndTimelineSlice } from '@/store/slices/uiAndTimelineSlice';
import type { SwarmStoreState } from '@/store/storeTypes';
import { createSnapshot } from '@/store/storeTypes';

const initial = createInitialSimulationState('flash-flood');

const initialSnapshot = createSnapshot({
  tick: initial.tick,
  hazards: initial.hazards,
  vehicles: initial.vehicles,
  facilities: initial.facilities,
  sosRequests: initial.sosRequests,
  orders: initial.orders,
  metrics: initial.metrics,
  debateCount: initial.debateMessages.length,
});

/**
 * Single-source-of-truth Zustand store coordinating HIVE RELIEF simulation state,
 * multi-agent Swarm telemetry, relief orders, and UI controls across all screens.
 */
export const useSwarmStore = create<SwarmStoreState>((set, get, store) => ({
  scenarioId: initial.preset.id,
  scenarioName: initial.preset.name,
  tick: initial.tick,
  maxRecordedTick: initial.tick,
  isPlaying: false,
  speed: 1,
  autonomyLevel: 'assisted',
  role: 'commander',
  theme: 'dark',
  useLiveWeather: false,
  liveWeatherCache: null,
  weather: initial.weather,
  hazards: initial.hazards,
  vehicles: initial.vehicles,
  facilities: initial.facilities,
  sosRequests: initial.sosRequests,
  orders: initial.orders,
  restockOrders: initial.restockOrders,
  agents: initial.agents,
  debateMessages: initial.debateMessages,
  notifications: initial.notifications,
  routesReplanned: initial.routesReplanned,
  metrics: initial.metrics,
  snapshots: [initialSnapshot],
  layers: {
    hazards: true,
    vehicles: true,
    depots: true,
    shelters: true,
    sos: true,
    routes: true,
    blockedRoads: true,
  },
  activeExplanation: null,
  lastSubmittedSosId: initial.sosRequests[0]?.id ?? null,
  offlineQueueCount: 0,
  demoState: { active: false, step: 0, label: '' },
  commandPaletteOpen: false,

  ...createUiAndTimelineSlice(set, get, store),
  ...createDispatchSlice(set, get, store),
  ...createDisruptionSlice(set, get, store),
}));
