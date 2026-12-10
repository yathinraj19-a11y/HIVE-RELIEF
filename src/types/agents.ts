import {
  DisasterType,
  Facility,
  HazardPolygon,
  LatLng,
  RouteResult,
  SOSRequest,
  SupplyType,
  Vehicle,
} from './entities';

export type AgentId =
  | 'weather'
  | 'fleet'
  | 'inventory'
  | 'triage'
  | 'route'
  | 'orchestrator';

export type AgentStatus = 'Idle' | 'Sensing' | 'Reasoning' | 'Acting';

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
  resilienceScore: number;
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

export type { LatLng };

