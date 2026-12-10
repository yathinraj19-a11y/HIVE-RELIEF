import type { QueuedOfflineSOS } from '@/lib/offlineQueue';
import type {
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

interface DemoBeat {
  active: boolean;
  step: number;
  label: string;
}

interface SosSubmissionPayload {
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
}

export interface SwarmStoreState {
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

  loadLiveWeather: () => Promise<void>;
  toggleWeatherSource: (useLive: boolean) => void;
  triggerDisasterSpike: () => void;
  approveOrder: (orderId: string) => void;
  rejectOrder: (orderId: string) => void;
  dispatchNearestToSos: (sosId: string) => string | null;
  submitCitizenSos: (payload: SosSubmissionPayload) => SOSRequest;
  syncOfflineSosBatch: (items: QueuedOfflineSOS[]) => number;
  setOfflineQueueCount: (count: number) => void;
  driverCheckIn: (vehicleId: string, fuelPct: number, note?: string) => void;
  dropWhatIfHazard: (center: LatLng, type: DisasterType, radiusKm: number) => void;
  toggleFacilityOperational: (facilityId: string) => void;
  toggleVehicleOperational: (vehicleId: string) => void;
  setDemoState: (demo: DemoBeat) => void;
  hydrateFromUrl: (params: URLSearchParams) => void;
}

/**
 * Creates a shallow-cloned Time-Machine snapshot for deterministic timeline scrubbing.
 */
export function createSnapshot(s: {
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

