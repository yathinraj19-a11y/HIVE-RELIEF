import type { Vehicle, VehicleType } from '@/types/swarm';

const DRIVER_NAMES = [
  'Arjun Gowda', 'Priya Nair', 'Karthik Rao', 'Meena Kumari', 'Vikram Shetty',
  'Ananya Iyer', 'Rohan Kulkarni', 'Deepak Verma', 'Sneha Reddy', 'Manoj Hegde',
  'Lakshmi Menon', 'Suresh Babu', 'Kavya Sharma', 'Nikhil Joshi', 'Divya Patel',
  'Ramesh Nayak', 'Pooja Bhat', 'Harish Deshmukh', 'Swati Deshpande', 'Ganesh Murthy',
  'Shruti Kamath', 'Prakash Tiwari', 'Nandini Raj', 'Vinay Prabhu', 'Asha Krishnan',
  'Siddharth Menon', 'Bhavna Chauhan', 'Tarun Bose', 'Geetha S', 'Kiran Acharya',
  'Varun Kulkarni', 'Neha Kapoor',
];

const VEHICLE_SPECS: Array<{
  callsign: string;
  type: VehicleType;
  lat: number;
  lng: number;
  speedKmh: number;
  capacityKg: number;
  fuelPct: number;
  homeFacilityId: string;
}> = [
  // 12 Heavy Trucks
  { callsign: 'TRK-01', type: 'truck', lat: 13.028, lng: 77.519, speedKmh: 44, capacityKg: 4500, fuelPct: 92, homeFacilityId: 'fac-depot-peenya' },
  { callsign: 'TRK-02', type: 'truck', lat: 13.025, lng: 77.548, speedKmh: 42, capacityKg: 4500, fuelPct: 86, homeFacilityId: 'fac-depot-peenya' },
  { callsign: 'TRK-03', type: 'truck', lat: 13.062, lng: 77.596, speedKmh: 46, capacityKg: 5000, fuelPct: 95, homeFacilityId: 'fac-depot-yelahanka' },
  { callsign: 'TRK-04', type: 'truck', lat: 13.035, lng: 77.597, speedKmh: 45, capacityKg: 4500, fuelPct: 78, homeFacilityId: 'fac-depot-hebbal' },
  { callsign: 'TRK-05', type: 'truck', lat: 12.984, lng: 77.728, speedKmh: 42, capacityKg: 4500, fuelPct: 88, homeFacilityId: 'fac-depot-whitefield' },
  { callsign: 'TRK-06', type: 'truck', lat: 13.002, lng: 77.676, speedKmh: 44, capacityKg: 4200, fuelPct: 74, homeFacilityId: 'fac-depot-whitefield' },
  { callsign: 'TRK-07', type: 'truck', lat: 12.852, lng: 77.660, speedKmh: 48, capacityKg: 5000, fuelPct: 91, homeFacilityId: 'fac-depot-ecity' },
  { callsign: 'TRK-08', type: 'truck', lat: 12.901, lng: 77.626, speedKmh: 43, capacityKg: 4500, fuelPct: 68, homeFacilityId: 'fac-depot-ecity' },
  { callsign: 'TRK-09', type: 'truck', lat: 12.917, lng: 77.484, speedKmh: 44, capacityKg: 4500, fuelPct: 84, homeFacilityId: 'fac-depot-kengeri' },
  { callsign: 'TRK-10', type: 'truck', lat: 12.977, lng: 77.571, speedKmh: 40, capacityKg: 4000, fuelPct: 79, homeFacilityId: 'fac-depot-majestic' },
  { callsign: 'TRK-11', type: 'truck', lat: 12.935, lng: 77.624, speedKmh: 41, capacityKg: 4000, fuelPct: 54, homeFacilityId: 'fac-depot-koramangala' },
  { callsign: 'TRK-12', type: 'truck', lat: 12.979, lng: 77.591, speedKmh: 42, capacityKg: 4200, fuelPct: 89, homeFacilityId: 'fac-depot-majestic' },

  // 10 Rapid Vans
  { callsign: 'VAN-01', type: 'van', lat: 12.998, lng: 77.552, speedKmh: 56, capacityKg: 1400, fuelPct: 90, homeFacilityId: 'fac-depot-peenya' },
  { callsign: 'VAN-02', type: 'van', lat: 13.005, lng: 77.571, speedKmh: 55, capacityKg: 1400, fuelPct: 82, homeFacilityId: 'fac-depot-majestic' },
  { callsign: 'VAN-03', type: 'van', lat: 12.975, lng: 77.606, speedKmh: 58, capacityKg: 1500, fuelPct: 93, homeFacilityId: 'fac-depot-majestic' },
  { callsign: 'VAN-04', type: 'van', lat: 12.978, lng: 77.640, speedKmh: 54, capacityKg: 1400, fuelPct: 76, homeFacilityId: 'fac-depot-whitefield' },
  { callsign: 'VAN-05', type: 'van', lat: 12.961, lng: 77.638, speedKmh: 56, capacityKg: 1500, fuelPct: 85, homeFacilityId: 'fac-depot-koramangala' },
  { callsign: 'VAN-06', type: 'van', lat: 12.929, lng: 77.583, speedKmh: 54, capacityKg: 1400, fuelPct: 71, homeFacilityId: 'fac-depot-koramangala' },
  { callsign: 'VAN-07', type: 'van', lat: 12.925, lng: 77.546, speedKmh: 55, capacityKg: 1400, fuelPct: 88, homeFacilityId: 'fac-depot-kengeri' },
  { callsign: 'VAN-08', type: 'van', lat: 12.912, lng: 77.644, speedKmh: 56, capacityKg: 1500, fuelPct: 64, homeFacilityId: 'fac-depot-ecity' },
  { callsign: 'VAN-09', type: 'van', lat: 13.044, lng: 77.621, speedKmh: 58, capacityKg: 1400, fuelPct: 91, homeFacilityId: 'fac-depot-hebbal' },
  { callsign: 'VAN-10', type: 'van', lat: 12.956, lng: 77.701, speedKmh: 53, capacityKg: 1400, fuelPct: 79, homeFacilityId: 'fac-depot-whitefield' },

  // 5 Amphibious Rescue Boats
  { callsign: 'BOT-01', type: 'boat', lat: 12.927, lng: 77.676, speedKmh: 34, capacityKg: 1800, fuelPct: 94, homeFacilityId: 'fac-depot-koramangala' },
  { callsign: 'BOT-02', type: 'boat', lat: 12.943, lng: 77.627, speedKmh: 32, capacityKg: 1800, fuelPct: 87, homeFacilityId: 'fac-depot-koramangala' },
  { callsign: 'BOT-03', type: 'boat', lat: 12.944, lng: 77.523, speedKmh: 35, capacityKg: 1600, fuelPct: 90, homeFacilityId: 'fac-depot-kengeri' },
  { callsign: 'BOT-04', type: 'boat', lat: 13.035, lng: 77.597, speedKmh: 34, capacityKg: 1800, fuelPct: 81, homeFacilityId: 'fac-depot-hebbal' },
  { callsign: 'BOT-05', type: 'boat', lat: 12.917, lng: 77.623, speedKmh: 33, capacityKg: 1600, fuelPct: 76, homeFacilityId: 'fac-depot-ecity' },

  // 5 Medical & Recon Drones
  { callsign: 'DRN-01', type: 'drone', lat: 12.979, lng: 77.591, speedKmh: 82, capacityKg: 65, fuelPct: 98, homeFacilityId: 'fac-depot-majestic' },
  { callsign: 'DRN-02', type: 'drone', lat: 13.062, lng: 77.596, speedKmh: 85, capacityKg: 65, fuelPct: 96, homeFacilityId: 'fac-depot-yelahanka' },
  { callsign: 'DRN-03', type: 'drone', lat: 12.954, lng: 77.668, speedKmh: 84, capacityKg: 70, fuelPct: 92, homeFacilityId: 'fac-depot-whitefield' },
  { callsign: 'DRN-04', type: 'drone', lat: 12.906, lng: 77.585, speedKmh: 80, capacityKg: 65, fuelPct: 88, homeFacilityId: 'fac-depot-ecity' },
  { callsign: 'DRN-05', type: 'drone', lat: 12.971, lng: 77.533, speedKmh: 82, capacityKg: 65, fuelPct: 94, homeFacilityId: 'fac-depot-peenya' },
];

export const INITIAL_VEHICLES: Vehicle[] = VEHICLE_SPECS.map((spec, idx) => ({
  id: `veh-${idx + 1}`,
  callsign: spec.callsign,
  type: spec.type,
  lat: spec.lat,
  lng: spec.lng,
  speedKmh: spec.speedKmh,
  fuelPct: spec.fuelPct,
  capacityKg: spec.capacityKg,
  cargoLoadKg: 0,
  cargoManifest: {},
  status: 'available',
  assignedOrderId: null,
  routeWaypoints: [],
  routeIndex: 0,
  driverName: DRIVER_NAMES[idx % DRIVER_NAMES.length],
  driverPhone: `+91-98450-${String(10100 + idx * 17).slice(0, 5)}`,
  lastCheckInTick: 0,
  etaMinutes: 0,
  homeFacilityId: spec.homeFacilityId,
  operational: true,
}));

