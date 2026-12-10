import { DETERMINISTIC_MODEL_ID } from '@/lib/constants';
import { haversineKm } from '@/lib/geo';
import { computeSafeRoute } from '@/lib/routing';
import type { Facility, HazardPolygon, ReliefOrder, SOSRequest, Vehicle } from '@/types/swarm';

/**
 * Builds a manual or voice-triggered `ReliefOrder` from the nearest operational depot
 * and vehicle to a target SOS beacon.
 */
export function buildManualDispatchBundle(params: {
  tick: number;
  sos: SOSRequest;
  vehicles: Vehicle[];
  facilities: Facility[];
  hazards: HazardPolygon[];
}): { order: ReliefOrder; availVeh: Vehicle; depot: Facility } | null {
  const { tick, sos, vehicles, facilities, hazards } = params;
  const availVeh = vehicles
    .filter((v) => v.operational && v.status === 'available' && v.fuelPct > 25)
    .sort((a, b) => haversineKm([a.lat, a.lng], [sos.lat, sos.lng]) - haversineKm([b.lat, b.lng], [sos.lat, sos.lng]))[0];
  const depot = facilities
    .filter((f) => f.operational && (f.kind === 'depot' || f.kind === 'warehouse'))
    .sort((a, b) => haversineKm([a.lat, a.lng], [sos.lat, sos.lng]) - haversineKm([b.lat, b.lng], [sos.lat, sos.lng]))[0];
  if (!availVeh || !depot) return null;

  const route = computeSafeRoute([depot.lat, depot.lng], [sos.lat, sos.lng], hazards, availVeh.type);
  const orderId = `ORD-MAN-${tick}-${sos.id}`;
  const order: ReliefOrder = {
    id: orderId,
    createdTick: tick,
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
      inputs: { 'SOS Urgency': sos.urgencyScore, 'Nearest Unit': availVeh.callsign, 'Route Risk': route.riskScore.toFixed(2) },
      alternatives: [],
      chosenOption: `${availVeh.callsign} (${route.durationMin} min)`,
      rationale: 'Direct Commander/Voice override dispatch using hazard-aware A*.',
      confidence: 0.92,
      llmPowered: false,
      modelUsed: DETERMINISTIC_MODEL_ID,
    },
  };

  return { order, availVeh, depot };
}

