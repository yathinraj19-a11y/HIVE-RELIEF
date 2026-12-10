import type { SOSCategory, SOSRequest, UrgencyBreakdown } from '@/types/swarm';
import { ROAD_NODES } from './roadNetwork';

export function computeUrgencyScore(
  peopleCount: number,
  vulnerableCount: number,
  medicalSeverity: number,
  waitTicks: number,
  category: SOSCategory
): { score: number; breakdown: UrgencyBreakdown } {
  const peopleScore = Math.min(25, Math.round(peopleCount * 0.9));
  const vulnerabilityScore = Math.min(25, Math.round(vulnerableCount * 2.2));
  const categoryBoost = category === 'medical' || category === 'rescue' ? 6 : 0;
  const medicalScore = Math.min(35, medicalSeverity * 6 + categoryBoost);
  const waitTimeScore = Math.min(15, Math.round(waitTicks * 0.6));
  const score = Math.min(100, peopleScore + vulnerabilityScore + medicalScore + waitTimeScore);
  return {
    score,
    breakdown: {
      peopleScore,
      vulnerabilityScore,
      medicalScore,
      waitTimeScore,
    },
  };
}

const CITIZEN_NAMES = [
  'Raghavendra K.', 'Shanthi Devi', 'Mohammed Imran', 'Latha Venkatesh', 'Nagaraj Patil',
  'Rekha Sundaram', 'Arvind Swamy', 'Fatima Begum', 'Praveen Kumar', 'Sumathi Rao',
  'Chetan Gowda', 'Anitha Murthy', 'Sandeep Kulkarni', 'Uma Maheshwari', 'Ashok Reddy',
  'Meenakshi Iyer', 'Basavaraj S.', 'Revathi Nair', 'Harsha Vardhan', 'Padma Priya',
  'Siddappa M.', 'Kalyani Devi', 'Vinod Bhat', 'Nirmala Joseph', 'Girish Shenoy',
  'Shobha Hegde', 'Raju Naidu', 'Malathi Krishnamurthy', 'Yogesh Deshpande', 'Geetha Rani',
  'Balaji Prasad', 'Savitha Pai',
];

const CATEGORIES: SOSCategory[] = ['rescue', 'medical', 'water', 'food', 'shelter'];

const NOTES_BY_CAT: Record<SOSCategory, string[]> = {
  rescue: [
    'Ground floor flooded up to 5ft, 2 elderly trapped on terrace.',
    'Submerged road culvert isolating residential lane, boat extraction requested.',
    'Fallen transformer blocking exit gate with rising storm drain water.',
    'Stranded commuters near underpass needing immediate evacuation.',
  ],
  medical: [
    'Insulin cold-chain depleted and pediatric fever spike in apartment block.',
    'Dialysis patient needs urgent transfer + trauma first-aid kits.',
    'Pregnant mother experiencing labor contractions; road cut off by debris.',
    'Asthma nebulizer power failure and respiratory distress cases.',
  ],
  water: [
    'Overhead tank contaminated by flood backflow; 40+ residents need potable water.',
    'Municipal main ruptured; community shelter out of drinking water.',
    'Infant formula water shortage at neighborhood relief hall.',
    'Dehydration reported among stranded construction workers.',
  ],
  food: [
    'Community kitchen submerged; cooked rations needed for 60 people.',
    'Senior citizen home cut off for 18 hours without dry rations.',
    'Daily-wage hostel cluster running low on food packets and ORS.',
    'School shelter hosting displaced families needs dinner rations.',
  ],
  shelter: [
    'Roof damaged by gusting winds; 18 residents require tarps and blankets.',
    'Power outage + cold rain; displaced families need thermal blankets.',
    'Wall collapse risk in low-lying tenement; relocation support needed.',
    'Transit bus passengers stranded near ring road needing shelter transfer.',
  ],
};

// Deterministic pseudo-random helper so SSR & client hydrate identically
function seeded(idx: number, salt: number): number {
  const x = Math.sin((idx + 1) * 9301 + salt * 49297) * 233280;
  return x - Math.floor(x);
}

/**
 * 64 rich SOS requests across time (ticks 0..48).
 * Ticks 0..2 are immediately active on launch; ticks 3..48 arrive progressively during simulation.
 */
export const INITIAL_SOS_EVENTS: SOSRequest[] = Array.from({ length: 64 }, (_, idx) => {
  const node = ROAD_NODES[(idx * 5 + 3) % ROAD_NODES.length];
  const jitterLat = (seeded(idx, 1) - 0.5) * 0.016;
  const jitterLng = (seeded(idx, 2) - 0.5) * 0.016;
  const category = CATEGORIES[(idx + Math.floor(seeded(idx, 3) * 3)) % CATEGORIES.length];
  const peopleCount = 3 + Math.floor(seeded(idx, 4) * 28);
  const vulnerableCount = Math.min(peopleCount, Math.floor(seeded(idx, 5) * 9));
  const medicalSeverity =
    category === 'medical' || category === 'rescue'
      ? 3 + Math.floor(seeded(idx, 6) * 3)
      : 1 + Math.floor(seeded(idx, 6) * 3);

  // First 12 SOS events are live at tick 0; remaining 52 stream in from tick 2..48
  const createdTick = idx < 12 ? 0 : 2 + Math.floor(((idx - 12) / 52) * 46);
  const { score, breakdown } = computeUrgencyScore(
    peopleCount,
    vulnerableCount,
    medicalSeverity,
    0,
    category
  );

  const notes = NOTES_BY_CAT[category];
  return {
    id: `SOS-${String(idx + 1).padStart(2, '0')}`,
    citizenName: CITIZEN_NAMES[idx % CITIZEN_NAMES.length],
    phone: `+91-99001-${String(20000 + idx * 131).slice(0, 5)}`,
    lat: Number((node.lat + jitterLat).toFixed(5)),
    lng: Number((node.lng + jitterLng).toFixed(5)),
    category,
    peopleCount,
    vulnerableCount,
    medicalSeverity,
    urgencyScore: score,
    urgencyBreakdown: breakdown,
    createdTick,
    status: 'pending',
    assignedVehicleId: null,
    assignedOrderId: null,
    note: notes[idx % notes.length],
    language: 'en',
  };
});

