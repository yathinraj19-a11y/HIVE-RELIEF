import { create } from 'zustand';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import { computeUrgencyScore } from '@/data/sosEvents';
import { runSwarmCycle } from '@/lib/agents/swarmAgents';
import { buildPolygonVertices, haversineKm } from '@/lib/geo';
import { QueuedOfflineSOS } from '@/lib/offlineQueue';
import { computeSafeRoute } from '@/lib/routing';
import {
  advanceSimulationTick,
  computeSwarmMetrics,
  createInitialSimulationState,
} from '@/lib/simulation';
import { fetchOpenMeteoWeather } from '@/lib/weather';
import {
  AgentId,
  AgentState,
  AutonomyLevel,
  DecisionExplanation,
  DisasterType,
  Facility,
  HazardPolygon,
  LatLng,
  MapLayerVisibility,
  NotificationItem,
  ReliefOrder,
  RestockOrder,
  SimulationSnapshot,
  SOSCategory,
  SOSRequest,
  SwarmDebateMessage,
  SwarmMetrics,
  ThemeMode,
  UserRole,
  Vehicle,
  WeatherState,
} from '@/types/swarm';

export interface DemoBeat {
  active: boolean;
  step: number;
  label: string;
}

interface SwarmStoreState {
  scenarioId: string;
  scenarioName: string;
  tick: number;
  maxRecordedTick: number;
  isPlaying: boolean;
  speed: 1 | 5 | 20;
  autonomyLevel: AutonomyLevel;
  role: UserRole;
  theme: ThemeMode;
  useLiveWeather: boolean;
  liveWeatherCache: WeatherState | null;
  weather: WeatherState;
  hazards: HazardPolygon[];
  vehicles: Vehicle[];
  facilities: Facility[];
  sosRequests: SOSRequest[];
  orders: ReliefOrder[];
  restockOrders: RestockOrder[];
  agents: Record<AgentId, AgentState>;
  debateMessages: SwarmDebateMessage[];
  notifications: NotificationItem[];
  routesReplanned: number;
  metrics: SwarmMetrics;
  snapshots: SimulationSnapshot[];
  layers: MapLayerVisibility;
  activeExplanation: DecisionExplanation | null;
  lastSubmittedSosId: string | null;
  offlineQueueCount: number;
  demoState: DemoBeat;
  commandPaletteOpen: boolean;

  // Actions
  loadScenario: (scenarioId: string) => void;
  stepTick: () => void;
  scrubToTick: (targetTick: number) => void;
  togglePlay: () => void;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: 1 | 5 | 20) => void;
  setAutonomyLevel: (level: AutonomyLevel) => void;
  setRole: (role: UserRole) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  toggleLayer: (key: keyof MapLayerVisibility) => void;
  setLayerVisibility: (key: keyof MapLayerVisibility, visible: boolean) => void;
  openExplanation: (exp: DecisionExplanation) => void;
  closeExplanation: () => void;
  setCommandPaletteOpen: (open: boolean) => void;
  markAllNotificationsRead: () => void;
  addNotification: (n: Omit<NotificationItem, 'id' | 'tick' | 'timestamp' | 'read'>) => void;

  // Operational Actions
  loadLiveWeather: () => Promise<void>;
  toggleWeatherSource: (useLive: boolean) => void;
  triggerDisasterSpike: () => void;
  approveOrder: (orderId: string) => void;
  rejectOrder: (orderId: string) => void;
  dispatchNearestToSos: (sosId: string) => string | null;
  submitCitizenSos: (payload: {
    citizenName: string;
    phone: string;
    lat: number;
    lng: number;
    category: SOSCategory;
    peopleCount: number;
    vulnerableCount: number;
    medicalSeverity: number;
    note: string;
    language: string;
    photoDataUrl?: string;
    offlineQueued?: boolean;
  }) => SOSRequest;
  syncOfflineSosBatch: (items: QueuedOfflineSOS[]) => number;
  setOfflineQueueCount: (count: number) => void;
  driverCheckIn: (vehicleId: string, fuelPct: number, note?: string) => void;

  // What-If Simulator Actions
  dropWhatIfHazard: (center: LatLng, type: DisasterType, radiusKm: number) => void;
  toggleFacilityOperational: (facilityId: string) => void;
  toggleVehicleOperational: (vehicleId: string) => void;

  // Demo & URL Share
  setDemoState: (demo: DemoBeat) => void;
  hydrateFromUrl: (params: URLSearchParams) => void;
}

const initial = createInitialSimulationState('flash-flood');

function createSnapshot(s: {
  tick: number;
  hazards: HazardPolygon[];
  vehicles: Vehicle[];
  facilities: Facility[];
  sosRequests: SOSRequest[];
  orders: ReliefOrder[];
  metrics: SwarmMetrics;
  debateCount: number;
}): SimulationSnapshot {
  return {
    tick: s.tick,
    hazards: s.hazards.map((h) => ({ ...h })),
    vehicles: s.vehicles.map((v) => ({ ...v })),
    facilities: s.facilities.map((f) => ({ ...f, stock: { ...f.stock } })),
    sosRequests: s.sosRequests.map((x) => ({ ...x })),
    orders: s.orders.map((o) => ({ ...o })),
    metrics: { ...s.metrics },
    debateCount: s.debateCount,
  };
}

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

export const useSwarmStore = create<SwarmStoreState>((set, get) => ({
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

    const allMessages = [...s.debateMessages, ...res.newMessages].slice(-80);
    const allNotifications = [...res.newNotifications, ...s.notifications].slice(0, 30);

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
      snapshots: [...s.snapshots.filter((sn) => sn.tick < res.tick), nextSnap].slice(-60),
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
      for (let i = 0; i < steps; i++) {
        get().stepTick();
      }
      set({ isPlaying: false });
    }
  },

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  setPlaying: (playing) => set({ isPlaying: playing }),
  setSpeed: (speed) => set({ speed }),
  setAutonomyLevel: (autonomyLevel) => set({ autonomyLevel }),
  setRole: (role) => set({ role }),
  setTheme: (theme) => set({ theme }),
  toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
  toggleLayer: (key) =>
    set((s) => ({ layers: { ...s.layers, [key]: !s.layers[key] } })),
  setLayerVisibility: (key, visible) =>
    set((s) => ({ layers: { ...s.layers, [key]: visible } })),
  openExplanation: (activeExplanation) => set({ activeExplanation }),
  closeExplanation: () => set({ activeExplanation: null }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  markAllNotificationsRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    })),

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
      ].slice(0, 30),
    })),

  loadLiveWeather: async () => {
    const live = await fetchOpenMeteoWeather();
    if (live) {
      set((s) => ({
        liveWeatherCache: live,
        weather: s.useLiveWeather ? live : s.weather,
      }));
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
        weather: {
          ...preset.weatherOverride,
          source: 'simulated',
          fetchedAt: 'Disaster Override',
        },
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
      debateMessages: [...s.debateMessages, spikeMsg],
    });
    get().addNotification({
      title: 'Disaster Escalation Triggered',
      message: `${newHazard.name} injected. Swarm agents are re-planning corridors.`,
      severity: 'critical',
    });
    get().stepTick();
  },

  approveOrder: (orderId) => {
    const s = get();
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return;

    const updatedOrders = s.orders.map((o) =>
      o.id === orderId ? { ...o, status: 'in_transit' as const, requiresApproval: false } : o
    );
    const updatedVehicles = s.vehicles.map((v) =>
      v.id === order.vehicleId
        ? {
            ...v,
            status: 'en_route' as const,
            routeWaypoints: order.route.coordinates,
            routeIndex: 0,
            etaMinutes: order.route.durationMin,
          }
        : v
    );
    const updatedSos = s.sosRequests.map((sos) =>
      order.sosIds.includes(sos.id) ? { ...sos, status: 'en_route' as const } : sos
    );

    const msg: SwarmDebateMessage = {
      id: `msg-app-${Date.now()}`,
      tick: s.tick,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      fromAgent: 'orchestrator',
      toAgent: 'fleet',
      severity: 'success',
      category: 'dispatch',
      message: `Commander Approved → ${order.vehicleCallsign}: ${order.id} cleared for immediate departure to ${order.toLabel}.`,
    };

    set({
      orders: updatedOrders,
      vehicles: updatedVehicles,
      sosRequests: updatedSos,
      debateMessages: [...s.debateMessages, msg],
    });
  },

  rejectOrder: (orderId) => {
    const s = get();
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return;

    const updatedOrders = s.orders.map((o) =>
      o.id === orderId ? { ...o, status: 'cancelled' as const, requiresApproval: false } : o
    );
    const updatedVehicles = s.vehicles.map((v) =>
      v.id === order.vehicleId
        ? { ...v, status: 'available' as const, assignedOrderId: null, routeWaypoints: [] }
        : v
    );
    const updatedSos = s.sosRequests.map((sos) =>
      order.sosIds.includes(sos.id)
        ? { ...sos, status: 'triaged' as const, assignedVehicleId: null, assignedOrderId: null }
        : sos
    );

    set({
      orders: updatedOrders,
      vehicles: updatedVehicles,
      sosRequests: updatedSos,
    });
  },

  dispatchNearestToSos: (sosId) => {
    const s = get();
    const sos = s.sosRequests.find((x) => x.id === sosId);
    if (!sos) return null;

    const availVeh = s.vehicles
      .filter((v) => v.operational && v.status === 'available' && v.fuelPct > 25)
      .sort(
        (a, b) =>
          haversineKm([a.lat, a.lng], [sos.lat, sos.lng]) -
          haversineKm([b.lat, b.lng], [sos.lat, sos.lng])
      )[0];

    const depot = s.facilities
      .filter((f) => f.operational && (f.kind === 'depot' || f.kind === 'warehouse'))
      .sort(
        (a, b) =>
          haversineKm([a.lat, a.lng], [sos.lat, sos.lng]) -
          haversineKm([b.lat, b.lng], [sos.lat, sos.lng])
      )[0];

    if (!availVeh || !depot) return null;

    const route = computeSafeRoute([depot.lat, depot.lng], [sos.lat, sos.lng], s.hazards, availVeh.type);
    const orderId = `ORD-MAN-${s.tick}-${sos.id}`;
    const order: ReliefOrder = {
      id: orderId,
      createdTick: s.tick,
      sosIds: [sos.id],
      fromFacilityId: depot.id,
      fromFacilityName: depot.name,
      toLat: sos.lat,
      toLng: sos.lng,
      toLabel: `${sos.id} (${sos.citizenName})`,
      vehicleId: availVeh.id,
      vehicleCallsign: availVeh.callsign,
      items: { water: 300, food: 200, medical_kits: 25 },
      route,
      status: 'in_transit',
      priority: sos.urgencyScore,
      riskScore: route.riskScore,
      requiresApproval: false,
      explanation: {
        title: `Manual/Voice Dispatch ${availVeh.callsign} → ${sos.id}`,
        summary: `Dispatched nearest unit ${availVeh.callsign} via safe route (${route.durationMin} min ETA).`,
        inputs: {
          'SOS Urgency': sos.urgencyScore,
          'Nearest Unit': availVeh.callsign,
          'Route Risk': route.riskScore.toFixed(2),
        },
        alternatives: [],
        chosenOption: `${availVeh.callsign} (${route.durationMin} min)`,
        rationale: 'Direct Commander/Voice override dispatch using hazard-aware A*.',
        confidence: 0.92,
        llmPowered: false,
        modelUsed: 'deterministic-swarm-v2',
      },
    };

    set({
      orders: [...s.orders, order],
      vehicles: s.vehicles.map((v) =>
        v.id === availVeh.id
          ? {
              ...v,
              lat: depot.lat,
              lng: depot.lng,
              status: 'en_route',
              assignedOrderId: orderId,
              routeWaypoints: route.coordinates,
              routeIndex: 0,
              etaMinutes: route.durationMin,
            }
          : v
      ),
      sosRequests: s.sosRequests.map((x) =>
        x.id === sos.id
          ? { ...x, status: 'en_route', assignedVehicleId: availVeh.id, assignedOrderId: orderId }
          : x
      ),
      debateMessages: [
        ...s.debateMessages,
        {
          id: `msg-cmd-${Date.now()}`,
          tick: s.tick,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          fromAgent: 'orchestrator',
          toAgent: 'fleet',
          severity: 'success',
          category: 'dispatch',
          message: `Commander Dispatch → ${availVeh.callsign}: Sent directly to ${sos.id} (${route.durationMin} min ETA, risk ${route.riskScore.toFixed(2)}).`,
          explanation: order.explanation,
        },
      ],
    });
    return availVeh.callsign;
  },

  submitCitizenSos: (payload) => {
    const s = get();
    const { score, breakdown } = computeUrgencyScore(
      payload.peopleCount,
      payload.vulnerableCount,
      payload.medicalSeverity,
      0,
      payload.category
    );

    const newSos: SOSRequest = {
      id: `SOS-${String(s.sosRequests.length + 1).padStart(2, '0')}`,
      citizenName: payload.citizenName || 'Citizen Reporter',
      phone: payload.phone || '+91-99000-00000',
      lat: payload.lat,
      lng: payload.lng,
      category: payload.category,
      peopleCount: payload.peopleCount,
      vulnerableCount: payload.vulnerableCount,
      medicalSeverity: payload.medicalSeverity,
      urgencyScore: score,
      urgencyBreakdown: breakdown,
      createdTick: s.tick,
      status: 'triaged',
      assignedVehicleId: null,
      assignedOrderId: null,
      note: payload.note,
      photoDataUrl: payload.photoDataUrl,
      language: payload.language,
      offlineQueued: payload.offlineQueued,
    };

    const nextSosList = [newSos, ...s.sosRequests];
    const swarmOut = runSwarmCycle({
      tick: s.tick,
      autonomyLevel: s.autonomyLevel === 'manual' ? 'assisted' : s.autonomyLevel,
      weather: s.weather,
      hazards: s.hazards,
      vehicles: s.vehicles,
      facilities: s.facilities,
      sosRequests: nextSosList,
      orders: s.orders,
      restockOrders: s.restockOrders,
      agents: s.agents,
      maxNewDispatches: 1,
    });

    const combinedOrders = [...s.orders, ...swarmOut.newOrders];
    const metrics = computeSwarmMetrics(
      swarmOut.updatedSos,
      combinedOrders,
      swarmOut.updatedFacilities,
      s.routesReplanned,
      s.tick
    );

    set({
      sosRequests: swarmOut.updatedSos,
      vehicles: swarmOut.updatedVehicles,
      facilities: swarmOut.updatedFacilities,
      orders: combinedOrders,
      agents: swarmOut.agents,
      debateMessages: [...s.debateMessages, ...swarmOut.newMessages].slice(-80),
      lastSubmittedSosId: newSos.id,
      metrics,
    });

    get().addNotification({
      title: `New Citizen SOS (${newSos.id})`,
      message: `${newSos.category.toUpperCase()} request for ${newSos.peopleCount} people (Urgency ${newSos.urgencyScore}/100).`,
      severity: newSos.urgencyScore >= 75 ? 'critical' : 'warning',
    });

    return swarmOut.updatedSos.find((x) => x.id === newSos.id) ?? newSos;
  },

  syncOfflineSosBatch: (items) => {
    let count = 0;
    for (const item of items) {
      get().submitCitizenSos({
        citizenName: item.citizenName,
        phone: item.phone,
        lat: item.lat,
        lng: item.lng,
        category: item.category,
        peopleCount: item.peopleCount,
        vulnerableCount: item.vulnerableCount,
        medicalSeverity: item.medicalSeverity,
        note: item.note,
        language: item.language,
        photoDataUrl: item.photoDataUrl,
        offlineQueued: false,
      });
      count++;
    }
    set({ offlineQueueCount: 0 });
    return count;
  },

  setOfflineQueueCount: (offlineQueueCount) => set({ offlineQueueCount }),

  driverCheckIn: (vehicleId, fuelPct, note) => {
    const s = get();
    set({
      vehicles: s.vehicles.map((v) =>
        v.id === vehicleId ? { ...v, fuelPct, lastCheckInTick: s.tick } : v
      ),
      debateMessages: [
        ...s.debateMessages,
        {
          id: `msg-drv-${Date.now()}`,
          tick: s.tick,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          fromAgent: 'fleet',
          toAgent: 'orchestrator',
          severity: 'info',
          category: 'dispatch',
          message: `Driver Check-In (${vehicleId}): Telemetry verified, fuel ${fuelPct}%${note ? ` — "${note}"` : ''}.`,
        },
      ],
    });
    get().addNotification({
      title: 'Field Driver Check-In',
      message: `Telemetry synced for unit ${vehicleId} (${fuelPct}% fuel).`,
      severity: 'info',
    });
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
    // Step tick so swarm immediately adapts and reroutes!
    get().stepTick();
  },

  toggleFacilityOperational: (facilityId) => {
    const s = get();
    set({
      facilities: s.facilities.map((f) =>
        f.id === facilityId ? { ...f, operational: !f.operational } : f
      ),
    });
    get().stepTick();
  },

  toggleVehicleOperational: (vehicleId) => {
    const s = get();
    set({
      vehicles: s.vehicles.map((v) =>
        v.id === vehicleId
          ? {
              ...v,
              operational: !v.operational,
              status: v.operational ? 'blocked' : 'available',
            }
          : v
      ),
    });
    get().stepTick();
  },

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
}));

