import { RoadEdge, RoadNode } from '@/types/swarm';

export const ROAD_NODES: RoadNode[] = [
  // North Ring & Peenya-Yelahanka
  { id: 'n-yelahanka', name: 'Yelahanka Hub', lat: 13.062, lng: 77.596 },
  { id: 'n-hebbal', name: 'Hebbal Interchange', lat: 13.035, lng: 77.597 },
  { id: 'n-peenya', name: 'Peenya Industrial Gate', lat: 13.028, lng: 77.519 },
  { id: 'n-goragunte', name: 'Goraguntepalya Junction', lat: 13.025, lng: 77.548 },
  { id: 'n-manyata', name: 'Manyata Ring Rd', lat: 13.044, lng: 77.621 },
  { id: 'n-hennur', name: 'Hennur Cross', lat: 13.036, lng: 77.646 },

  // West & Central-West
  { id: 'n-rajaji', name: 'Rajajinagar Chord Rd', lat: 12.998, lng: 77.552 },
  { id: 'n-malleswaram', name: 'Malleswaram Circle', lat: 13.005, lng: 77.571 },
  { id: 'n-vijayanagar', name: 'Vijayanagar Metro', lat: 12.971, lng: 77.533 },
  { id: 'n-kengeri', name: 'Kengeri Satellite Hub', lat: 12.917, lng: 77.484 },
  { id: 'n-mysore-rd', name: 'Mysore Rd Nayandahalli', lat: 12.944, lng: 77.523 },
  { id: 'n-chamarajpet', name: 'Chamarajpet Market', lat: 12.958, lng: 77.561 },

  // Core Central
  { id: 'n-majestic', name: 'Majestic Central Transit', lat: 12.977, lng: 77.571 },
  { id: 'n-vidhana', name: 'Vidhana Soudha Sector', lat: 12.979, lng: 77.591 },
  { id: 'n-mg-road', name: 'MG Road Command Plaza', lat: 12.975, lng: 77.606 },
  { id: 'n-shivaji', name: 'Shivajinagar Bus Bay', lat: 12.985, lng: 77.602 },
  { id: 'n-richmond', name: 'Richmond Circle', lat: 12.966, lng: 77.596 },
  { id: 'n-lalbagh', name: 'Lalbagh West Gate', lat: 12.951, lng: 77.581 },

  // East & Whitefield Corridor
  { id: 'n-indiranagar', name: 'Indiranagar 100ft Rd', lat: 12.978, lng: 77.640 },
  { id: 'n-kr-puram', name: 'KR Puram Cable Bridge', lat: 13.002, lng: 77.676 },
  { id: 'n-marathahalli', name: 'Marathahalli Bridge', lat: 12.956, lng: 77.701 },
  { id: 'n-whitefield', name: 'Whitefield Hope Farm', lat: 12.984, lng: 77.728 },
  { id: 'n-domlur', name: 'Domlur Flyover', lat: 12.961, lng: 77.638 },
  { id: 'n-hal', name: 'HAL Airport Strip', lat: 12.954, lng: 77.668 },

  // South-Central & Koramangala-Bellandur
  { id: 'n-koramangala', name: 'Koramangala Water Tank', lat: 12.935, lng: 77.624 },
  { id: 'n-ejipura', name: 'Ejipura Inner Ring', lat: 12.943, lng: 77.627 },
  { id: 'n-silkboard', name: 'Silk Board Junction', lat: 12.917, lng: 77.623 },
  { id: 'n-hsr', name: 'HSR Sector 2 Grid', lat: 12.912, lng: 77.644 },
  { id: 'n-bellandur', name: 'Bellandur Lake Causeway', lat: 12.927, lng: 77.676 },
  { id: 'n-sarjapur', name: 'Sarjapur Outer Ring', lat: 12.911, lng: 77.684 },

  // Deep South
  { id: 'n-jayanagar', name: 'Jayanagar 4th Block', lat: 12.929, lng: 77.583 },
  { id: 'n-jpnagar', name: 'JP Nagar Central', lat: 12.906, lng: 77.585 },
  { id: 'n-banashankari', name: 'Banashankari Ring Rd', lat: 12.925, lng: 77.546 },
  { id: 'n-bommanahalli', name: 'Bommanahalli NH44', lat: 12.901, lng: 77.626 },
  { id: 'n-ecity', name: 'Electronic City Phase 1', lat: 12.852, lng: 77.660 },
  { id: 'n-bannerghatta', name: 'Bannerghatta Perimeter', lat: 12.868, lng: 77.593 },
];

function haversineKm(a: RoadNode, b: RoadNode): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const q =
    s1 * s1 +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      s2 *
      s2;
  return Number((2 * R * Math.asin(Math.sqrt(q))).toFixed(2));
}

const nodeMap = new Map(ROAD_NODES.map((n) => [n.id, n]));

const EDGE_DEFS: Array<[string, string, RoadEdge['roadType'], number]> = [
  ['n-yelahanka', 'n-hebbal', 'highway', 60],
  ['n-yelahanka', 'n-manyata', 'arterial', 50],
  ['n-hebbal', 'n-goragunte', 'highway', 55],
  ['n-hebbal', 'n-manyata', 'highway', 60],
  ['n-hebbal', 'n-malleswaram', 'arterial', 45],
  ['n-hebbal', 'n-vidhana', 'arterial', 45],
  ['n-peenya', 'n-goragunte', 'highway', 55],
  ['n-peenya', 'n-vijayanagar', 'arterial', 40],
  ['n-goragunte', 'n-rajaji', 'arterial', 45],
  ['n-goragunte', 'n-malleswaram', 'arterial', 45],
  ['n-manyata', 'n-hennur', 'highway', 55],
  ['n-manyata', 'n-shivaji', 'arterial', 40],
  ['n-hennur', 'n-kr-puram', 'highway', 55],
  ['n-hennur', 'n-indiranagar', 'arterial', 45],
  ['n-rajaji', 'n-malleswaram', 'local', 35],
  ['n-rajaji', 'n-vijayanagar', 'arterial', 40],
  ['n-rajaji', 'n-majestic', 'arterial', 40],
  ['n-malleswaram', 'n-majestic', 'arterial', 40],
  ['n-malleswaram', 'n-vidhana', 'arterial', 40],
  ['n-vijayanagar', 'n-mysore-rd', 'arterial', 45],
  ['n-vijayanagar', 'n-chamarajpet', 'local', 35],
  ['n-vijayanagar', 'n-majestic', 'arterial', 40],
  ['n-kengeri', 'n-mysore-rd', 'highway', 60],
  ['n-kengeri', 'n-banashankari', 'arterial', 45],
  ['n-mysore-rd', 'n-chamarajpet', 'arterial', 45],
  ['n-mysore-rd', 'n-banashankari', 'arterial', 45],
  ['n-chamarajpet', 'n-majestic', 'local', 35],
  ['n-chamarajpet', 'n-lalbagh', 'local', 35],
  ['n-chamarajpet', 'n-banashankari', 'arterial', 40],
  ['n-majestic', 'n-vidhana', 'arterial', 35],
  ['n-majestic', 'n-lalbagh', 'arterial', 35],
  ['n-vidhana', 'n-mg-road', 'arterial', 40],
  ['n-vidhana', 'n-shivaji', 'local', 35],
  ['n-vidhana', 'n-richmond', 'arterial', 40],
  ['n-mg-road', 'n-shivaji', 'local', 35],
  ['n-mg-road', 'n-richmond', 'arterial', 40],
  ['n-mg-road', 'n-indiranagar', 'arterial', 45],
  ['n-mg-road', 'n-domlur', 'arterial', 45],
  ['n-shivaji', 'n-indiranagar', 'arterial', 40],
  ['n-richmond', 'n-lalbagh', 'arterial', 40],
  ['n-richmond', 'n-koramangala', 'arterial', 40],
  ['n-richmond', 'n-ejipura', 'arterial', 40],
  ['n-lalbagh', 'n-jayanagar', 'arterial', 40],
  ['n-indiranagar', 'n-kr-puram', 'highway', 55],
  ['n-indiranagar', 'n-domlur', 'local', 35],
  ['n-indiranagar', 'n-hal', 'arterial', 45],
  ['n-kr-puram', 'n-marathahalli', 'highway', 55],
  ['n-kr-puram', 'n-whitefield', 'arterial', 45],
  ['n-marathahalli', 'n-whitefield', 'arterial', 40],
  ['n-marathahalli', 'n-hal', 'arterial', 45],
  ['n-marathahalli', 'n-bellandur', 'bridge', 50],
  ['n-domlur', 'n-hal', 'arterial', 45],
  ['n-domlur', 'n-ejipura', 'bridge', 45],
  ['n-hal', 'n-bellandur', 'arterial', 45],
  ['n-koramangala', 'n-ejipura', 'local', 35],
  ['n-koramangala', 'n-silkboard', 'arterial', 45],
  ['n-koramangala', 'n-jayanagar', 'arterial', 40],
  ['n-ejipura', 'n-bellandur', 'bridge', 45],
  ['n-silkboard', 'n-hsr', 'highway', 50],
  ['n-silkboard', 'n-jayanagar', 'arterial', 45],
  ['n-silkboard', 'n-bommanahalli', 'highway', 55],
  ['n-hsr', 'n-bellandur', 'highway', 55],
  ['n-hsr', 'n-sarjapur', 'arterial', 45],
  ['n-hsr', 'n-bommanahalli', 'arterial', 45],
  ['n-bellandur', 'n-sarjapur', 'bridge', 45],
  ['n-sarjapur', 'n-ecity', 'arterial', 45],
  ['n-jayanagar', 'n-jpnagar', 'arterial', 40],
  ['n-jayanagar', 'n-banashankari', 'arterial', 45],
  ['n-jpnagar', 'n-banashankari', 'arterial', 45],
  ['n-jpnagar', 'n-bommanahalli', 'arterial', 45],
  ['n-jpnagar', 'n-bannerghatta', 'arterial', 45],
  ['n-banashankari', 'n-bannerghatta', 'arterial', 45],
  ['n-bommanahalli', 'n-ecity', 'highway', 65],
  ['n-bannerghatta', 'n-ecity', 'arterial', 45],
];

export const ROAD_EDGES: RoadEdge[] = EDGE_DEFS.map(([from, to, roadType, baseSpeedKmh], idx) => {
  const a = nodeMap.get(from)!;
  const b = nodeMap.get(to)!;
  return {
    id: `edge-${idx + 1}`,
    from,
    to,
    distanceKm: haversineKm(a, b),
    baseSpeedKmh,
    roadType,
  };
});

