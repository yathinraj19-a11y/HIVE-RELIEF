export type LatLng = [number, number];

export type DisasterType = 'flood' | 'cyclone' | 'earthquake' | 'wildfire' | 'monsoon';
export type AutonomyLevel = 'manual' | 'assisted' | 'autonomous';
export type UserRole = 'commander' | 'driver' | 'citizen';
export type ThemeMode = 'dark' | 'light';

export type AgentId =
  | 'weather'
  | 'fleet'
  | 'inventory'
  | 'triage'
  | 'route'
  | 'orchestrator';

export type AgentStatus = 'Idle' | 'Sensing' | 'Reasoning' | 'Acting';

export type SupplyType =
  | 'water'
  | 'food'
  | 'medicine'
  | 'blankets'
  | 'fuel'
  | 'medical_kits';

export type SOSCategory = 'water' | 'food' | 'medical' | 'rescue' | 'shelter';
export type VehicleType = 'truck' | 'van' | 'boat' | 'drone';
export type VehicleStatus =
  | 'available'
  | 'en_route'
  | 'delivering'
  | 'returning'
  | 'refueling'
  | 'blocked';

export type FacilityKind = 'depot' | 'warehouse' | 'hospital' | 'shelter';

export interface RoadNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface RoadEdge {
  id: string;
  from: string;
  to: string;
  distanceKm: number;
  baseSpeedKmh: number;
  roadType: 'highway' | 'arterial' | 'bridge' | 'local';
}

export interface HazardPolygon {
  id: string;
  name: string;
  type: DisasterType;
  severity: number; // 0.0 to 1.0
  center: LatLng;
  radiusKm: number;
  vertices: LatLng[];
  projectedVertices: LatLng[]; // T+25 min projection
  growthRateKmPerTick: number;
  driftLatPerTick: number;
  driftLngPerTick: number;
  active: boolean;
  startTick: number;
}

export interface Vehicle {
  id: string;
  callsign: string;
  type: VehicleType;
  lat: number;
  lng: number;
  speedKmh: number;
  fuelPct: number;
  capacityKg: number;
  cargoLoadKg: number;
  cargoManifest: Partial<Record<SupplyType, number>>;
  status: VehicleStatus;
  assignedOrderId: string | null;
  routeWaypoints: LatLng[];
  routeIndex: number;
  driverName: string;
  driverPhone: string;
  lastCheckInTick: number;
  etaMinutes: number;
  homeFacilityId: string;
  operational: boolean;
}

export interface Facility {
  id: string;
  name: string;
  kind: FacilityKind;
  lat: number;
  lng: number;
  capacityPeople: number;
  currentOccupancy: number;
  stock: Record<SupplyType, number>;
  dailyBurn: Record<SupplyType, number>;
  expiryRiskDays: Record<SupplyType, number>;
  operational: boolean;
}

export interface UrgencyBreakdown {
  peopleScore: number;
  vulnerabilityScore: number;
  medicalScore: number;
  waitTimeScore: number;
}

export type SOSStatus = 'pending' | 'triaged' | 'assigned' | 'en_route' | 'fulfilled';

export interface SOSRequest {
  id: string;
  citizenName: string;
  phone: string;
  lat: number;
  lng: number;
  category: SOSCategory;
  peopleCount: number;
  vulnerableCount: number;
  medicalSeverity: number; // 1 to 5
  urgencyScore: number; // 0 to 100
  urgencyBreakdown: UrgencyBreakdown;
  createdTick: number;
  status: SOSStatus;
  assignedVehicleId: string | null;
  assignedOrderId: string | null;
  note: string;
  photoDataUrl?: string;
  language?: string;
  offlineQueued?: boolean;
  clusterId?: string;
}

export interface RouteAlternative {
  label: string;
  durationMin: number;
  distanceKm: number;
  riskScore: number;
  blocked: boolean;
}

export interface RouteResult {
  pathNodeIds: string[];
  coordinates: LatLng[];
  distanceKm: number;
  durationMin: number;
  riskScore: number; // 0.0 to 1.0
  blockedByHazardIds: string[];
  alternativesEvaluated: RouteAlternative[];
}

export interface DecisionAlternative {
  option: string;
  score: number;
  risk: number;
  etaMin: number;
  rejectedReason?: string;
}

export interface DecisionExplanation {
  title: string;
  summary: string;
  inputs: Record<string, string | number>;
  alternatives: DecisionAlternative[];
  chosenOption: string;
  rationale: string;
  confidence: number;
  llmPowered: boolean;
  modelUsed: string;
}

export type OrderStatus =
  | 'pending_approval'
  | 'approved'
  | 'in_transit'
  | 'rerouting'
  | 'delivered'
  | 'cancelled';

export interface ReliefOrder {
  id: string;
  createdTick: number;
  sosIds: string[];
  fromFacilityId: string;
  fromFacilityName: string;
  toLat: number;
  toLng: number;
  toLabel: string;
  vehicleId: string;
  vehicleCallsign: string;
  items: Partial<Record<SupplyType, number>>;
  route: RouteResult;
  status: OrderStatus;
  priority: number;
  riskScore: number;
  requiresApproval: boolean;
  approvalReason?: string;
  explanation: DecisionExplanation;
  deliveredTick?: number;
}

export interface SwarmDebateMessage {
  id: string;
  tick: number;
  timestamp: string;
  fromAgent: AgentId;
  toAgent: AgentId | 'human';
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  category: 'hazard' | 'routing' | 'triage' | 'inventory' | 'dispatch' | 'conflict';
  explanation?: DecisionExplanation;
}

export interface AgentState {
  id: AgentId;
  name: string;
  shortName: string;
  role: string;
  status: AgentStatus;
  lastRunTick: number;
  cycleCount: number;
  summary: string;
  metrics: Record<string, string | number>;
  recentOutput: string;
  logicDescription: string;
  color: string;
}

export interface WeatherState {
  temperatureC: number;
  windSpeedKmh: number;
  precipitationMm: number;
  humidityPct: number;
  condition: string;
  source: 'open-meteo' | 'simulated';
  fetchedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'success';
  tick: number;
  timestamp: string;
  read: boolean;
}

export interface RestockOrder {
  id: string;
  facilityId: string;
  facilityName: string;
  supplyType: SupplyType;
  quantity: number;
  reason: string;
  urgency: 'high' | 'medium';
  createdTick: number;
  status: 'queued' | 'dispatched';
}

export interface SwarmMetrics {
  livesReached: number;
  avgResponseTimeMin: number;
  baselineResponseTimeMin: number;
  supplyCoveragePct: number;
  routesReplanned: number;
  activeDispatches: number;
  completedDeliveries: number;
  resilienceScore: number; // 0 to 100
  pendingSosCount: number;
}

export interface ScenarioPreset {
  id: string;
  name: string;
  disasterType: DisasterType;
  severityLabel: string;
  description: string;
  weatherOverride: Omit<WeatherState, 'fetchedAt' | 'source'>;
  hazards: Omit<HazardPolygon, 'vertices' | 'projectedVertices'>[];
}

export interface SimulationSnapshot {
  tick: number;
  hazards: HazardPolygon[];
  vehicles: Vehicle[];
  facilities: Facility[];
  sosRequests: SOSRequest[];
  orders: ReliefOrder[];
  metrics: SwarmMetrics;
  debateCount: number;
}

export interface MapLayerVisibility {
  hazards: boolean;
  vehicles: boolean;
  depots: boolean;
  shelters: boolean;
  sos: boolean;
  routes: boolean;
  blockedRoads: boolean;
}

