export type LatLng = [number, number];

export type DisasterType = 'flood' | 'cyclone' | 'earthquake' | 'wildfire' | 'monsoon';
export type AutonomyLevel = 'manual' | 'assisted' | 'autonomous';
export type UserRole = 'commander' | 'driver' | 'citizen';
export type ThemeMode = 'dark' | 'light';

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
  severity: number;
  center: LatLng;
  radiusKm: number;
  vertices: LatLng[];
  projectedVertices: LatLng[];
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
  medicalSeverity: number;
  urgencyScore: number;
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
  riskScore: number;
  blockedByHazardIds: string[];
  alternativesEvaluated: RouteAlternative[];
}

