# HIVE RELIEF — Architecture Overview

## 1. Directory Structure

| Directory | Responsibility |
|-----------|----------------|
| `src/app/` | Next.js App Router pages (`/`, `/command-center`, `/sos`, `/inventory`, `/fleet`, `/analytics`, `/simulator`, `/agents`), global layout, error boundary, and `/api/agent-reason` route. |
| `src/components/` | Reusable UI primitives (`ui/`), global shell (`AppNavbar`, `CommandPalette`, `ExplainDrawer`, `ApprovalModal`), Leaflet map wrappers, and feature-specific subcomponents (`command-center/`, `sos/`, `landing/`). |
| `src/hooks/` | Custom React hooks (`useSosForm`, `useCommandCenterActions`, `useLeafletMap`) isolating form validation, voice commands, and Leaflet lifecycle from presentation components. |
| `src/lib/` | Pure domain engines: hazard-aware A* pathfinding (`astar.ts`, `routing.ts`), geospatial helpers (`geo.ts`), simulation tick engine (`simulation.ts`, `simulationHelpers.ts`), Zod schemas (`validation.ts`), urgency scoring (`urgency.ts`), shared constants (`constants.ts`), typed errors (`errors.ts`), and PDF/CSV exporters (`exportReport.ts`). |
| `src/lib/agents/` | Modular 6-agent Swarm implementation (`weatherAgent.ts`, `fleetAgent.ts`, `inventoryAgent.ts`, `triageAgent.ts`, `dispatchMatcher.ts`, `orchestratorAgent.ts`, `initialAgents.ts`, `clock.ts`). |
| `src/store/` | Single-source-of-truth Zustand store (`useSwarmStore.ts`) composed from modular slices (`slices/uiAndTimelineSlice.ts`, `slices/dispatchSlice.ts`, `slices/disruptionSlice.ts`) and typed state definitions (`storeTypes.ts`). |
| `src/data/` | Typed seed datasets: road graph (`roadNetwork.ts`), 25 facilities (`facilitiesHubs.ts`, `facilitiesShelters.ts`), 32 vehicles (`vehicles.ts`), 64 SOS events (`sosEvents.ts`), 5 disaster scenarios (`scenarios.ts`), and 5-language i18n dictionary (`i18n.ts`). |
| `src/config/` | Single-file regional deployment config (`region.ts`). |
| `src/types/` | Shared domain TypeScript interfaces (`entities.ts`, `agents.ts`, `swarm.ts`). |

---

## 2. Data Flow

1. **Bootstrap**: `createInitialSimulationState` hydrates the chosen `ScenarioPreset`, computes initial hazard polygons + T+25m forecast boundaries, and runs an initial `runSwarmCycle`.
2. **Tick Loop & Time-Machine**: `Providers` ticks `useSwarmStore.stepTick()` when playing (`1x` / `5x` / `20x`). Each tick expands hazards, depletes shelter/hospital reserves, advances en-route vehicles, auto-reroutes convoys intersecting expanding hazards, executes the 6-agent Swarm cycle, and records a `SimulationSnapshot` for instant Time-Machine scrubbing.
3. **Citizen Offline-First Flow**: `SosForm` validates and sanitizes inputs via Zod (`sosFormSchema`). When offline, requests persist in IndexedDB (`offlineQueue.ts`) and auto-sync into `submitCitizenSos` when connectivity returns.
4. **Optional External Services**: Live weather (`weather.ts` → Open-Meteo), road geometry display (`fetchOsrmGeometry` → OSRM), and LLM reasoning (`/api/agent-reason` → Gemini when `GEMINI_API_KEY` is configured) all fail over cleanly to local deterministic engines.

---

## 3. The Six Specialized Swarm Agents

1. **Weather Sentinel Agent (`weatherAgent.ts`)**: Tracks active hazard cells and atmospheric conditions, broadcasting polygon expansion warnings to Route Safety.
2. **Fleet Tracker Agent (`fleetAgent.ts`)**: Monitors readiness, active missions, and low-fuel alerts (`<35%`) across all 32 multi-modal vehicles (trucks, vans, boats, drones).
3. **Inventory Scout Agent (`inventoryAgent.ts`)**: Audits commodity burn runways (`<36h`) and expiry windows (`<=7d`) across 25 depots, hospitals, and shelters, emitting automated restock orders.
4. **Needs Triage Agent (`triageAgent.ts`)**: Computes explainable `0–100` urgency scores weighted by people count, vulnerable citizens, medical severity, and wait-time escalation.
5. **Route Safety Agent (`astar.ts`, `routing.ts`)**: Runs hazard-penalized A* pathfinding across the 36-node road graph with terrain-aware modality scoring (amphibious boats, aerial drones) and mid-transit rerouting.
6. **Orchestrator Agent (`orchestratorAgent.ts`, `dispatchMatcher.ts`)**: Matches needs → stocked depots → optimal vehicles → safe routes, records **Swarm Debate** messages with `DecisionExplanation` payloads, and gates high-risk dispatches (`risk >= 0.45` or Priority-1 `>= 88`) in `assisted` autonomy mode for Human-in-the-Loop approval.

