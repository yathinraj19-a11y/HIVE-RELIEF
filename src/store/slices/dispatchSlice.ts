import type { StateCreator } from 'zustand';
import { computeUrgencyScore } from '@/data/sosEvents';
import { runSwarmCycle } from '@/lib/agents/swarmAgents';
import { MAX_DEBATE_MESSAGES } from '@/lib/constants';
import { computeSwarmMetrics } from '@/lib/simulation';
import { buildManualDispatchBundle } from '@/store/slices/sosDispatchHelper';
import type { SwarmStoreState } from '@/store/storeTypes';
import type { SOSRequest, SwarmDebateMessage } from '@/types/swarm';

type DispatchKeys =
  | 'approveOrder'
  | 'rejectOrder'
  | 'dispatchNearestToSos'
  | 'submitCitizenSos'
  | 'syncOfflineSosBatch'
  | 'setOfflineQueueCount'
  | 'driverCheckIn';

function nowClock(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Zustand slice handling human-in-the-loop order approvals, manual/voice dispatch,
 * citizen SOS ingestion, offline batch sync, and field driver check-ins.
 */
export const createDispatchSlice: StateCreator<
  SwarmStoreState,
  [],
  [],
  Pick<SwarmStoreState, DispatchKeys>
> = (set, get) => ({
  approveOrder: (orderId) => {
    const s = get();
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return;

    const msg: SwarmDebateMessage = {
      id: `msg-app-${Date.now()}`,
      tick: s.tick,
      timestamp: nowClock(),
      fromAgent: 'orchestrator',
      toAgent: 'fleet',
      severity: 'success',
      category: 'dispatch',
      message: `Commander Approved → ${order.vehicleCallsign}: ${order.id} cleared for immediate departure to ${order.toLabel}.`,
    };

    set({
      orders: s.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'in_transit', requiresApproval: false } : o
      ),
      vehicles: s.vehicles.map((v) =>
        v.id === order.vehicleId
          ? { ...v, status: 'en_route', routeWaypoints: order.route.coordinates, routeIndex: 0, etaMinutes: order.route.durationMin }
          : v
      ),
      sosRequests: s.sosRequests.map((sos) =>
        order.sosIds.includes(sos.id) ? { ...sos, status: 'en_route' } : sos
      ),
      debateMessages: [...s.debateMessages, msg].slice(-MAX_DEBATE_MESSAGES),
    });
  },

  rejectOrder: (orderId) => {
    const s = get();
    const order = s.orders.find((o) => o.id === orderId);
    if (!order) return;

    set({
      orders: s.orders.map((o) =>
        o.id === orderId ? { ...o, status: 'cancelled', requiresApproval: false } : o
      ),
      vehicles: s.vehicles.map((v) =>
        v.id === order.vehicleId ? { ...v, status: 'available', assignedOrderId: null, routeWaypoints: [] } : v
      ),
      sosRequests: s.sosRequests.map((sos) =>
        order.sosIds.includes(sos.id)
          ? { ...sos, status: 'triaged', assignedVehicleId: null, assignedOrderId: null }
          : sos
      ),
    });
  },

  dispatchNearestToSos: (sosId) => {
    const s = get();
    const sos = s.sosRequests.find((x) => x.id === sosId);
    if (!sos) return null;

    const bundle = buildManualDispatchBundle({
      tick: s.tick,
      sos,
      vehicles: s.vehicles,
      facilities: s.facilities,
      hazards: s.hazards,
    });
    if (!bundle) return null;

    const { order, availVeh, depot } = bundle;
    const cmdMsg: SwarmDebateMessage = {
      id: `msg-cmd-${Date.now()}`,
      tick: s.tick,
      timestamp: nowClock(),
      fromAgent: 'orchestrator',
      toAgent: 'fleet',
      severity: 'success',
      category: 'dispatch',
      message: `Commander Dispatch → ${availVeh.callsign}: Sent directly to ${sos.id} (${order.route.durationMin} min ETA, risk ${order.route.riskScore.toFixed(2)}).`,
      explanation: order.explanation,
    };

    set({
      orders: [...s.orders, order],
      vehicles: s.vehicles.map((v) =>
        v.id === availVeh.id
          ? { ...v, lat: depot.lat, lng: depot.lng, status: 'en_route', assignedOrderId: order.id, routeWaypoints: order.route.coordinates, routeIndex: 0, etaMinutes: order.route.durationMin }
          : v
      ),
      sosRequests: s.sosRequests.map((x) =>
        x.id === sos.id ? { ...x, status: 'en_route', assignedVehicleId: availVeh.id, assignedOrderId: order.id } : x
      ),
      debateMessages: [...s.debateMessages, cmdMsg].slice(-MAX_DEBATE_MESSAGES),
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

    const swarmOut = runSwarmCycle({
      tick: s.tick,
      autonomyLevel: s.autonomyLevel === 'manual' ? 'assisted' : s.autonomyLevel,
      weather: s.weather,
      hazards: s.hazards,
      vehicles: s.vehicles,
      facilities: s.facilities,
      sosRequests: [newSos, ...s.sosRequests],
      orders: s.orders,
      restockOrders: s.restockOrders,
      agents: s.agents,
      maxNewDispatches: 1,
    });
    const combinedOrders = [...s.orders, ...swarmOut.newOrders];

    set({
      sosRequests: swarmOut.updatedSos,
      vehicles: swarmOut.updatedVehicles,
      facilities: swarmOut.updatedFacilities,
      orders: combinedOrders,
      agents: swarmOut.agents,
      debateMessages: [...s.debateMessages, ...swarmOut.newMessages].slice(-MAX_DEBATE_MESSAGES),
      lastSubmittedSosId: newSos.id,
      metrics: computeSwarmMetrics(swarmOut.updatedSos, combinedOrders, swarmOut.updatedFacilities, s.routesReplanned, s.tick),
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
      get().submitCitizenSos({ ...item, offlineQueued: false });
      count++;
    }
    set({ offlineQueueCount: 0 });
    return count;
  },

  setOfflineQueueCount: (offlineQueueCount) => set({ offlineQueueCount }),

  driverCheckIn: (vehicleId, fuelPct, note) => {
    const s = get();
    const drvMsg: SwarmDebateMessage = {
      id: `msg-drv-${Date.now()}`,
      tick: s.tick,
      timestamp: nowClock(),
      fromAgent: 'fleet',
      toAgent: 'orchestrator',
      severity: 'info',
      category: 'dispatch',
      message: `Driver Check-In (${vehicleId}): Telemetry verified, fuel ${fuelPct}%${note ? ` — "${note}"` : ''}.`,
    };
    set({
      vehicles: s.vehicles.map((v) => (v.id === vehicleId ? { ...v, fuelPct, lastCheckInTick: s.tick } : v)),
      debateMessages: [...s.debateMessages, drvMsg].slice(-MAX_DEBATE_MESSAGES),
    });
    get().addNotification({
      title: 'Field Driver Check-In',
      message: `Telemetry synced for unit ${vehicleId} (${fuelPct}% fuel).`,
      severity: 'info',
    });
  },
});
