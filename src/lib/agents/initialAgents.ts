import type { AgentId, AgentState } from '@/types/swarm';

/**
 * Default bootstrap states for all 6 specialized HIVE RELIEF Swarm agents.
 */
export const INITIAL_AGENT_STATES: Record<AgentId, AgentState> = {
  weather: {
    id: 'weather',
    name: 'Weather Sentinel Agent',
    shortName: 'Weather Sentinel',
    role: 'Atmospheric telemetry & hazard polygon growth forecasting',
    status: 'Sensing',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Monitoring Open-Meteo telemetry + active hazard vectors.',
    metrics: { activeHazards: 3, maxSeverity: '88%', windKmh: 44 },
    recentOutput: 'Tracking Bellandur & Vrishabhavathi expansion cones.',
    logicDescription:
      'Ingests Open-Meteo precipitation, wind, and simulated disaster parameters to project polygon expansion vectors at T+25 min.',
    color: '#06b6d4',
  },
  fleet: {
    id: 'fleet',
    name: 'Fleet Tracker Agent',
    shortName: 'Fleet Tracker',
    role: 'Multi-modal vehicle telemetry, fuel & capacity dispatch readiness',
    status: 'Sensing',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Tracking 32 vehicles (trucks, vans, boats, drones) across grid.',
    metrics: { available: 26, enRoute: 6, lowFuel: 1 },
    recentOutput: 'Amphibious boats positioned near submerged south-east lakes.',
    logicDescription:
      'Continuously polls GPS coordinates, fuel reserves (<30% alert), payload utilization, and terrain compatibility (boat vs truck vs drone).',
    color: '#3b82f6',
  },
  inventory: {
    id: 'inventory',
    name: 'Inventory Scout Agent',
    shortName: 'Inventory Scout',
    role: 'Depot/hospital/shelter stock monitoring & depletion prediction',
    status: 'Reasoning',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Auditing 15 supply hubs & 10 shelters for shortage/expiry risk.',
    metrics: { criticalHubs: 4, expiryAlerts: 3, restocksQueued: 2 },
    recentOutput: 'Flagged Bellandur Camp water depletion (<29h); restock queued.',
    logicDescription:
      'Computes stock-to-burn runway hours across 6 essential commodities, detects expiry windows <10 days, and emits automated restock requests.',
    color: '#10b981',
  },
  triage: {
    id: 'triage',
    name: 'Needs Triage Agent',
    shortName: 'Needs Triage',
    role: 'SOS urgency scoring, vulnerability weighting & spatial clustering',
    status: 'Reasoning',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Prioritizing active citizen SOS queue with explainable urgency.',
    metrics: { activeSos: 12, criticalCount: 4, topScore: 92 },
    recentOutput: 'Elevated medical & elderly-trapped SOS clusters to Priority-1.',
    logicDescription:
      'Scores SOS events 0–100 using weighted people count (25%), vulnerable citizens (25%), medical severity (35%), and wait-time escalation (15%).',
    color: '#ec4899',
  },
  route: {
    id: 'route',
    name: 'Route Safety Agent',
    shortName: 'Route Safety',
    role: 'Hazard-aware A* pathfinding & dynamic detour re-planning',
    status: 'Acting',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Evaluating road graph edge weights against expanding hazards.',
    metrics: { blockedEdges: 5, avgRisk: '0.16', replans: 1 },
    recentOutput: 'Avoided Bellandur Causeway; routed convoy via Sarjapur ORR.',
    logicDescription:
      'Executes hazard-penalized A* pathfinding on the 36-node road network; triggers instant reroutes when active waypoints intersect expanding polygons.',
    color: '#f59e0b',
  },
  orchestrator: {
    id: 'orchestrator',
    name: 'Orchestrator (Dispatcher) Agent',
    shortName: 'Orchestrator',
    role: 'End-to-end matching, conflict resolution & human-in-the-loop gating',
    status: 'Acting',
    lastRunTick: 0,
    cycleCount: 1,
    summary: 'Coordinating needs → depots → fleet → safe routes autonomously.',
    metrics: { activeOrders: 5, pendingApproval: 1, autonomy: 'assisted' },
    recentOutput: 'Dispatched TRK-07 & BOT-01; requested Commander sign-off on high-risk leg.',
    logicDescription:
      'Resolves multi-agent conflicts (e.g., speed vs safety, low-fuel warnings) via weighted utility scoring and escalates high-risk dispatches (>=0.45) for human approval.',
    color: '#a855f7',
  },
};

