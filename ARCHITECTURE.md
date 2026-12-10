# HIVE RELIEF — Architecture Overview

## 1. Directory Structure

| Directory | Responsibility |
|-----------|----------------|
| `src/app/` | Next.js App Router pages (`/`, `/command-center`, `/sos`, `/inventory`, `/fleet`, `/analytics`, `/simulator`, `/agents`), global layout, error boundary, and `/api/agent-reason` route. |
| `src/components/` | Pure presentation components (`ui/` primitives, `AppNavbar`, `CommandPalette`, `ExplainDrawer`, `ApprovalModal`, `SwarmMap`, and feature subcomponents under `command-center/`, `sos/`, `inventory/`, `fleet/`, `analytics/`, `landing/`). |
| `src/hooks/` | Custom React hooks (`useSosForm`, `useCitizenSosPortal`, `useCommandCenterActions`, `useCommandPaletteActions`, `useFleetManagement`, `useLeafletMap`) isolating side effects, form validation, offline queue sync, and store derivations from UI rendering. |
| `src/lib/` | Pure domain engines: hazard-aware A* pathfinding (`astar.ts`, `routing.ts`), geospatial math (`geo.ts`), simulation tick engine (`simulation.ts`, `simulationHelpers.ts`), Zod schemas & type-safe boundary parsers (`validation.ts`, `parsers.ts`), inventory/analytics computations (`inventoryAnalytics.ts`, `analyticsHelpers.ts`), urgency scoring (`urgency.ts`), shared constants (`constants.ts`), typed errors (`errors.ts`), and PDF/CSV exporters (`exportReport.ts`). |
| `src/lib/agents/` | Modular 6-agent Swarm implementation (`weatherAgent.ts`, `fleetAgent.ts`, `inventoryAgent.ts`, `triageAgent.ts`, `dispatchMatcher.ts`, `orchestratorAgent.ts`, `initialAgents.ts`, `clock.ts`, `swarmAgents.ts`). |
| `src/store/` | Single-source-of-truth Zustand store (`useSwarmStore.ts`) composed from modular slices (`slices/uiAndTimelineSlice.ts`, `slices/dispatchSlice.ts`, `slices/disruptionSlice.ts`, `slices/sosDispatchHelper.ts`) and typed state definitions (`storeTypes.ts`). |
| `src/data/` | Typed seed datasets: 36-node road graph (`roadNetwork.ts`), 25 facilities (`facilitiesHubs.ts`, `facilitiesShelters.ts`), 32 vehicles (`vehicles.ts`), 64 SOS events (`sosEvents.ts`), 5 disaster scenarios (`scenarios.ts`), and 5-language i18n dictionary (`i18n.ts`). |
| `src/config/` | Single-file regional deployment config (`region.ts`). |
| `src/types/` | Shared domain TypeScript interfaces (`entities.ts`, `agents.ts`, `swarm.ts`, `speech.d.ts`). |

---

## 2. Data Flow & Simulation Pipeline

```mermaid
flowchart TD
  UI["App Router Pages & Hooks (UI Presentation + Actions)"]
  Citizen["Citizen SOS Portal (/sos)"]
  IDB["IndexedDB Offline Queue (offlineQueue.ts)"]
  Store["Zustand Store (useSwarmStore + 3 Slices)"]
  Sim["Simulation Engine (simulation.ts + simulationHelpers.ts)"]
  Route["Hazard-Aware A* Router (astar.ts + routing.ts)"]
  Swarm["6-Agent Swarm Cycle (orchestratorAgent.ts)"]
  External["Optional External APIs (Open-Meteo, OSRM, Gemini)"]

  Citizen -->|"Zod Validated (validation.ts)"| Store
  Citizen -.->|"When Offline"| IDB
  IDB -.->|"Auto-Sync on Online"| Store

  UI <-->|"Selectors & Actions"| Store
  Store -->|"Tick Advance / Scrub / What-If"| Sim
  Sim -->|"Expand Hazards & Deplete Stock"| Swarm
  Sim <-->|"Check & Reroute Convoys"| Route
  Swarm -->|"Match Depots -> Fleet -> Safe Paths"| Route
  Swarm -->|"Dispatch Orders + Debate Feed + HitL Gate"| Store
  External -.->|"Zod-Validated Failover to Deterministic Engines"| Store
```

1. **Bootstrap**: `createInitialSimulationState` hydrates the chosen `ScenarioPreset`, computes initial hazard polygons + T+25m projected boundaries, and runs an initial `runSwarmCycle`.
2. **Tick Loop & Time-Machine**: `Providers` advances `useSwarmStore.stepTick()` when playing (`1x` / `5x` / `20x`). Each tick expands hazards, depletes shelter/hospital stock, advances en-route vehicles, auto-reroutes convoys intersecting expanding hazards, executes the 6-agent Swarm cycle, and stores a `SimulationSnapshot` for instant Time-Machine scrubbing.
3. **Citizen Offline-First Flow**: `useSosForm` validates and sanitizes inputs via Zod (`sosFormSchema`). When offline, requests persist in IndexedDB (`offlineQueue.ts`) and auto-sync into `submitCitizenSos` when connectivity returns.
4. **External Boundary Failover**: Live weather (`weather.ts` → Open-Meteo), road geometry (`routing.ts` → OSRM), and natural-language reasoning (`/api/agent-reason` → Gemini when `GEMINI_API_KEY` is configured) validate responses with Zod and fail over cleanly to deterministic local engines.

---

## 3. Agent Responsibilities

| Agent | Module | Inputs | Outputs | Status Triggers |
|-------|--------|--------|---------|-----------------|
| **Weather Sentinel** | `weatherAgent.ts` | Live/override `WeatherState`, active `HazardPolygon[]`, `tick` | Hazard expansion telemetry & corridor breach warnings (`Weather → Route`) | `acting` if critical severity (`>= 0.75`), else `sensing` |
| **Fleet Tracker** | `fleetAgent.ts` | 32 multi-modal `Vehicle[]` (position, speed, fuel, capacity, status) | Readiness counts, active convoy summary, low-fuel alerts (`< 35%`) | `acting` when dispatches are en route, else `sensing` |
| **Inventory Scout** | `inventoryAgent.ts` | 25 `Facility[]` (depots, hospitals, shelters) & commodity reserves | Burn runway audits (`< 36h`), expiry alerts (`<= 7d`), auto `RestockOrder[]` | `acting` when shortages/restocks trigger, else `sensing` |
| **Needs Triage** | `triageAgent.ts` | Incoming & queued `SOSRequest[]` + `tick` wait escalation | Recalculated `0–100` urgency scores (`urgency.ts`), top priority queues | `acting` on Priority-1 cases (`urgency >= 80`), else `sensing` |
| **Route Safety** | `astar.ts`, `routing.ts` | 36-node road graph, `HazardPolygon[]`, vehicle modality, origin/dest | Optimal hazard-penalized path, blocked edges, risk score, mid-transit reroutes | `acting` when active routes exist, else `idle` |
| **Orchestrator** | `orchestratorAgent.ts`, `dispatchMatcher.ts` | Triaged SOS queue, stocked facilities, ready vehicles, `AutonomyLevel` | Relief orders, inventory reservations, **Swarm Debate** messages + `DecisionExplanation`, HitL approvals | `acting` on dispatch/gate, `reasoning` if deferred, else `idle` |

---

## 4. Key Design Decisions & Trade-Offs

- **Deterministic Swarm First, Optional Cloud Augmentation**: Core dispatch, hazard-penalized routing, and natural-language debate reasoning work offline with zero API keys; Gemini (`/api/agent-reason`), OSRM, and Open-Meteo act as optional enhancers behind Zod response schemas (`parsers.ts`). Trade-off: deterministic messages follow structured templates when offline, guaranteeing sub-50ms tick determinism and reliable Time-Machine playback.
- **Single-Source-of-Truth Sliced Zustand Store**: All routes (`/command-center`, `/inventory`, `/fleet`, `/analytics`, `/simulator`, `/agents`, `/sos`) subscribe to one store composed of focused slices (`uiAndTimelineSlice`, `dispatchSlice`, `disruptionSlice`), preventing metric drift between screens while keeping actions testable without UI mounting.
- **In-Memory 36-Node Road Graph for Hazard-Aware A***: Evaluating polygon intersections against every road edge inside A* lets the swarm score terrain modality (boats ignoring floods, drones bypassing ground obstacles) and compute exact bypass paths in under 2ms per tick without rate-limited external routing calls.
- **Boundary Parsing Over Type Assertions**: External API responses, URL search parameters, and DOM `<select>` values pass through typed parsers and Zod schemas (`parsers.ts`, `validation.ts`) instead of `as` casts or `!` non-null assertions, enforced by ESLint (`complexity <= 10`, `max-depth <= 3`, `no-non-null-assertion`, `consistent-type-imports`).
