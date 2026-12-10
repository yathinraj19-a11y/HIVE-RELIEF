import { DETERMINISTIC_MODEL_ID, MIN_DISPATCH_FUEL_PCT } from '@/lib/constants';
import { haversineKm } from '@/lib/geo';
import { computeSafeRoute } from '@/lib/routing';
import type {
  DecisionAlternative,
  DecisionExplanation,
  Facility,
  HazardPolygon,
  RouteResult,
  SOSCategory,
  SOSRequest,
  SupplyType,
  Vehicle,
} from '@/types/swarm';

/**
 * Maps an SOS category to its standard relief supply manifest.
 * @param cat Citizen emergency category.
 * @returns Required unit counts across essential commodities.
 */
export function categoryToSupply(cat: SOSCategory): Record<SupplyType, number> {
  switch (cat) {
    case 'water':
      return { water: 450, food: 80, medicine: 10, blankets: 20, fuel: 0, medical_kits: 5 };
    case 'food':
      return { water: 150, food: 420, medicine: 10, blankets: 30, fuel: 0, medical_kits: 5 };
    case 'medical':
      return { water: 100, food: 60, medicine: 180, blankets: 20, fuel: 0, medical_kits: 65 };
    case 'rescue':
      return { water: 120, food: 90, medicine: 40, blankets: 60, fuel: 0, medical_kits: 35 };
    case 'shelter':
      return { water: 200, food: 160, medicine: 25, blankets: 140, fuel: 0, medical_kits: 15 };
  }
}

/**
 * Selects the nearest operational depot or warehouse with sufficient stock for the SOS payload.
 */
export function selectDepotForSos(
  facilities: Facility[],
  sos: SOSRequest,
  reqItems: Record<SupplyType, number>
): Facility | undefined {
  return facilities
    .filter((f) => f.operational && (f.kind === 'depot' || f.kind === 'warehouse'))
    .map((f) => ({
      fac: f,
      distKm: haversineKm([f.lat, f.lng], [sos.lat, sos.lng]),
      hasStock:
        f.stock.water >= (reqItems.water ?? 0) &&
        f.stock.food >= (reqItems.food ?? 0) &&
        f.stock.medicine >= (reqItems.medicine ?? 0),
    }))
    .filter((d) => d.hasStock)
    .sort((a, b) => a.distKm - b.distKm)[0]?.fac;
}

/**
 * Ranks available vehicles for a dispatch based on proximity, terrain compatibility, and capacity.
 */
export function rankVehiclesForSos(
  vehicles: Vehicle[],
  depot: Facility,
  sos: SOSRequest,
  inFlood: boolean,
  neededKg: number
): Array<{ vehicle: Vehicle; scoreDist: number }> {
  return vehicles
    .filter(
      (v) =>
        v.operational &&
        v.status === 'available' &&
        v.fuelPct >= MIN_DISPATCH_FUEL_PCT &&
        (v.type !== 'drone' || sos.category === 'medical')
    )
    .map((v) => {
      const distToDepot = haversineKm([v.lat, v.lng], [depot.lat, depot.lng]);
      const terrainBonus =
        inFlood && v.type === 'boat' ? -6 : sos.category === 'medical' && v.type === 'drone' ? -5 : 0;
      const capPenalty = v.capacityKg < neededKg && v.type !== 'drone' ? 6 : 0;
      return { vehicle: v, scoreDist: distToDepot + terrainBonus + capPenalty };
    })
    .sort((a, b) => a.scoreDist - b.scoreDist);
}

/**
 * Builds an explainable `DecisionExplanation` object comparing up to 3 candidate vehicles.
 */
export function buildDispatchExplanation(params: {
  sos: SOSRequest;
  depot: Facility;
  chosen: Vehicle;
  route: RouteResult;
  candidates: Array<{ vehicle: Vehicle }>;
  hazards: HazardPolygon[];
  inFlood: boolean;
}): DecisionExplanation {
  const { sos, depot, chosen, route, candidates, hazards, inFlood } = params;
  const alternatives: DecisionAlternative[] = candidates.slice(0, 3).map((cand, idx) => {
    const altRoute =
      idx === 0
        ? route
        : computeSafeRoute([depot.lat, depot.lng], [sos.lat, sos.lng], hazards, cand.vehicle.type);
    const score = Math.max(15, Math.round(98 - altRoute.riskScore * 45 - altRoute.durationMin * 0.9 - idx * 6));
    return {
      option: `${cand.vehicle.callsign} (${cand.vehicle.type}) from ${depot.name.split(' ')[0]}`,
      score,
      risk: altRoute.riskScore,
      etaMin: altRoute.durationMin,
      rejectedReason:
        idx === 0
          ? undefined
          : altRoute.riskScore > route.riskScore
            ? 'Higher hazard exposure along route'
            : 'Longer dispatch positioning time',
    };
  });

  const rationale =
    inFlood && chosen.type === 'boat'
      ? `Target lies inside flood polygon; selected amphibious ${chosen.callsign} to bypass submerged roads with ${route.riskScore.toFixed(2)} risk.`
      : route.alternativesEvaluated.some((a) => a.blocked)
        ? `Direct corridor blocked by active hazard; Route Safety Agent selected safe detour (+${route.durationMin} min ETA, risk ${route.riskScore.toFixed(2)}).`
        : `Optimal utility score combining shortest safe ETA (${route.durationMin} min), ${Math.round(chosen.fuelPct)}% fuel reserve, and ${route.riskScore.toFixed(2)} corridor risk.`;

  return {
    title: `Dispatch ${chosen.callsign} → ${sos.id}`,
    summary: `Assigned ${chosen.callsign} (${chosen.type}) from ${depot.name} to serve ${sos.peopleCount} citizens (${sos.category}).`,
    inputs: {
      'SOS Urgency': `${sos.urgencyScore}/100`,
      'People / Vulnerable': `${sos.peopleCount} / ${sos.vulnerableCount}`,
      'Source Hub': depot.name,
      'Vehicle Fuel': `${Math.round(chosen.fuelPct)}%`,
      'Route Distance': `${route.distanceKm} km`,
      'Route Risk': route.riskScore.toFixed(2),
    },
    alternatives,
    chosenOption: alternatives[0]?.option ?? chosen.callsign,
    rationale,
    confidence: Number((0.94 - route.riskScore * 0.25).toFixed(2)),
    llmPowered: false,
    modelUsed: DETERMINISTIC_MODEL_ID,
  };
}

