import { StateCreator } from 'zustand';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import {
  MAX_DEBATE_MESSAGES,
  MAX_NOTIFICATIONS,
  MAX_SNAPSHOT_HISTORY,
} from '@/lib/constants';
import { advanceSimulationTick, createInitialSimulationState } from '@/lib/simulation';
import { createSnapshot, SwarmStoreState } from '@/store/storeTypes';
import { AutonomyLevel } from '@/types/swarm';

type SliceKeys =
  | 'loadScenario'
  | 'stepTick'
  | 'scrubToTick'
  | 'togglePlay'
  | 'setPlaying'
  | 'setSpeed'
  | 'setAutonomyLevel'
  | 'setRole'
  | 'setTheme'
  | 'toggleTheme'
  | 'toggleLayer'
  | 'setLayerVisibility'
  | 'openExplanation'
  | 'closeExplanation'
  | 'setCommandPaletteOpen'
  | 'markAllNotificationsRead'
  | 'addNotification'
  | 'setDemoState'
  | 'hydrateFromUrl';

/**
 * Zustand slice managing simulation clock, Time-Machine snapshots, UI controls, and notifications.
 */
export const createUiAndTimelineSlice: StateCreator<
  SwarmStoreState,
  [],
  [],
  Pick<SwarmStoreState, SliceKeys>
> = (set, get) => ({
  loadScenario: (scenarioId) => {
    const next = createInitialSimulationState(scenarioId);
    const snap = createSnapshot({
      tick: next.tick,
      hazards: next.hazards,
      vehicles: next.vehicles,
      facilities: next.facilities,
      sosRequests: next.sosRequests,
      orders: next.orders,
      metrics: next.metrics,
      debateCount: next.debateMessages.length,
    });
    set({
      scenarioId: next.preset.id,
      scenarioName: next.preset.name,
      tick: next.tick,
      maxRecordedTick: next.tick,
      isPlaying: false,
      weather: next.weather,
      hazards: next.hazards,
      vehicles: next.vehicles,
      facilities: next.facilities,
      sosRequests: next.sosRequests,
      orders: next.orders,
      restockOrders: next.restockOrders,
      agents: next.agents,
      debateMessages: next.debateMessages,
      notifications: next.notifications,
      routesReplanned: next.routesReplanned,
      metrics: next.metrics,
      snapshots: [snap],
    });
  },

  stepTick: () => {
    const s = get();
    const res = advanceSimulationTick({
      tick: s.tick,
      autonomyLevel: s.autonomyLevel,
      weather: s.weather,
      hazards: s.hazards,
      vehicles: s.vehicles,
      facilities: s.facilities,
      sosRequests: s.sosRequests,
      orders: s.orders,
      restockOrders: s.restockOrders,
      agents: s.agents,
      routesReplanned: s.routesReplanned,
    });

    const allMessages = [...s.debateMessages, ...res.newMessages].slice(-MAX_DEBATE_MESSAGES);
    const allNotifications = [...res.newNotifications, ...s.notifications].slice(0, MAX_NOTIFICATIONS);
    const nextSnap = createSnapshot({
      tick: res.tick,
      hazards: res.hazards,
      vehicles: res.vehicles,
      facilities: res.facilities,
      sosRequests: res.sosRequests,
      orders: res.orders,
      metrics: res.metrics,
      debateCount: allMessages.length,
    });

    set({
      tick: res.tick,
      maxRecordedTick: Math.max(s.maxRecordedTick, res.tick),
      hazards: res.hazards,
      vehicles: res.vehicles,
      facilities: res.facilities,
      sosRequests: res.sosRequests,
      orders: res.orders,
      restockOrders: res.restockOrders,
      agents: res.agents,
      debateMessages: allMessages,
      notifications: allNotifications,
      routesReplanned: res.routesReplanned,
      metrics: res.metrics,
      snapshots: [...s.snapshots.filter((sn) => sn.tick < res.tick), nextSnap].slice(-MAX_SNAPSHOT_HISTORY),
    });
  },

  scrubToTick: (targetTick) => {
    const s = get();
    const existing = s.snapshots.find((sn) => sn.tick === targetTick);
    if (existing) {
      set({
        isPlaying: false,
        tick: existing.tick,
        hazards: existing.hazards,
        vehicles: existing.vehicles,
        facilities: existing.facilities,
        sosRequests: existing.sosRequests,
        orders: existing.orders,
        metrics: existing.metrics,
      });
      return;
    }

    if (targetTick > s.tick) {
      const steps = Math.min(25, targetTick - s.tick);
      for (let i = 0; i < steps; i++) get().stepTick();
      set({ isPlaying: false });
    }
  },

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setPlaying: (isPlaying) => set({ isPlaying }),
  setSpeed: (speed) => set({ speed }),
  setAutonomyLevel: (autonomyLevel) => set({ autonomyLevel }),
  setRole: (role) => set({ role }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
  toggleLayer: (key) => set((s) => ({ layers: { ...s.layers, [key]: !s.layers[key] } })),
  setLayerVisibility: (key, visible) =>
    set((s) => ({ layers: { ...s.layers, [key]: visible } })),
  openExplanation: (activeExplanation) => set({ activeExplanation }),
  closeExplanation: () => set({ activeExplanation: null }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  markAllNotificationsRead: () =>
    set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),

  addNotification: (n) =>
    set((s) => ({
      notifications: [
        {
          ...n,
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tick: s.tick,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          read: false,
        },
        ...s.notifications,
      ].slice(0, MAX_NOTIFICATIONS),
    })),

  setDemoState: (demoState) => set({ demoState }),

  hydrateFromUrl: (params) => {
    const sc = params.get('scenario');
    const aut = params.get('autonomy') as AutonomyLevel | null;
    const t = Number(params.get('tick'));
    if (sc && SCENARIO_PRESETS.some((p) => p.id === sc)) {
      get().loadScenario(sc);
    }
    if (aut && ['manual', 'assisted', 'autonomous'].includes(aut)) {
      set({ autonomyLevel: aut });
    }
    if (!Number.isNaN(t) && t > 1) {
      get().scrubToTick(Math.min(20, t));
    }
  },
});

