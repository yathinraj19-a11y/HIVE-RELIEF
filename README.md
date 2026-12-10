# HIVE RELIEF — Autonomous Emergency Response & Supply Chain Logistics Swarm

**HIVE RELIEF** is an AI-powered emergency response and disaster supply chain orchestration platform. Six specialized AI agents continuously monitor weather conditions and expanding hazard polygons, track multi-modal rescue fleets, audit depot/hospital/shelter inventories, triage citizen SOS beacons, compute hazard-aware A* routes, and coordinate relief dispatches with transparent **Swarm Debate** reasoning and Human-in-the-Loop approval gates.

> **Zero Paid API Keys Required**: Works 100% out-of-the-box with free OpenStreetMap/CARTO tiles, Open-Meteo live weather (plus simulated disaster overrides), an in-app hazard-aware A* road-graph router, and a deterministic swarm reasoning engine (with optional `GEMINI_API_KEY` enhancement).

---

## Quick Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional environment variable (`.env.local`):
```env
GEMINI_API_KEY=your_google_gemini_api_key
```
When `GEMINI_API_KEY` is present, `/api/agent-reason` uses `gemini-2.0-flash` for natural-language reasoning text; without it, HIVE RELIEF seamlessly uses its deterministic rule-based reasoning engine.

To configure a different metropolitan region, edit a single file: `src/config/region.ts`.

---

## Multi-Agent Swarm Architecture

```mermaid
flowchart LR
    W["Weather Sentinel Agent\n(Open-Meteo + Hazard Cones)"] -->|"T+25m Polygon Forecasts"| R["Route Safety Agent\n(Hazard-Aware A* Router)"]
    F["Fleet Tracker Agent\n(32 Trucks, Vans, Boats, Drones)"] -->|"Unit Readiness & Fuel"| O["Orchestrator Agent\n(Dispatcher & Conflict Resolver)"]
    I["Inventory Scout Agent\n(25 Depots, Hospitals, Shelters)"] -->|"Runway & Auto-Restocks"| O
    T["Needs Triage Agent\n(Explainable 0-100 Urgency)"] -->|"Prioritized SOS Queue"| O
    R -->|"Safe Routes & Risk Scores"| O
    O -->|"High-Risk Gate (Assisted)"| H["Human Commander Approval"]
    O -->|"Swarm Debate Feed"| UI["Command Center & Citizen Tracker"]
```

### The 6 Specialized Agents
1. **Weather Sentinel Agent** (`src/lib/agents/swarmAgents.ts`): Monitors Open-Meteo telemetry and simulated disaster cells (flood, cyclone, earthquake, wildfire, monsoon), projecting T+25 min polygon expansion vectors.
2. **Fleet Tracker Agent**: Tracks 32 vehicles (12 heavy trucks, 10 rapid vans, 5 amphibious boats, 5 medical drones) with GPS coordinates, fuel reserves, payload capacity, and terrain matching.
3. **Inventory Scout Agent**: Audits 15 depots/warehouses/hospitals and 10 shelters across 6 commodities (`water`, `food`, `medicine`, `blankets`, `fuel`, `medical_kits`), computing hours-to-depletion, expiry risks, and automated restock orders.
4. **Needs Triage Agent**: Scores citizen SOS requests (0–100) using explainable factors: people affected (25%), vulnerable citizens (25%), medical severity (35%), and wait-time escalation (15%).
5. **Route Safety Agent** (`src/lib/routing.ts`): Executes hazard-penalized A* pathfinding on the 36-node road network (`src/data/roadNetwork.ts`) and triggers mid-transit auto-rerouting when hazards intersect active routes.
6. **Orchestrator (Dispatcher) Agent**: Matches needs → depots → vehicles → routes, resolves inter-agent conflicts in the **Swarm Debate** feed, attaches **"Explain this"** decision payloads, and escalates risky dispatches (`>= 0.45` risk or Priority-1 medical) for Human-in-the-Loop approval.

---

## Key Screens & Capabilities
- **Landing Page (`/`)**: Animated swarm topology hero, live stats ticker, and one-click **Run Live Demo**.
- **Command Center (`/command-center`)**: Interactive Leaflet map with 7 layer toggles, 6 Agent cards, Swarm Debate live feed + Explainability drawer, Disaster Time-Machine scrubber (`1x` / `5x` / `20x`), Voice Commands, Autonomy toggle (`Manual` / `Assisted` / `Autonomous`), Shareable URL state, PDF & CSV exports, and mobile bottom-sheet tabs.
- **Citizen SOS Portal (`/sos`)**: Offline-first PWA with IndexedDB queuing + auto-sync, Web Speech API voice input, 5 languages (English, Hindi, Kannada, Tamil, Telugu), low-bandwidth mode, and live vehicle ETA tracker.
- **Supply & Inventory (`/inventory`)**: Depletion runway heatmap, expiry alerts, and auto-generated restock orders.
- **Fleet Management (`/fleet`)**: 32-unit telemetry grid, route playback scrubber, and Field Driver check-in.
- **Analytics & Resilience Score (`/analytics`)**: Recharts visualizations comparing Swarm ETA vs No-Swarm Baseline and PDF/CSV incident reporting.
- **What-If Simulator (`/simulator`)**: Click-to-drop custom hazard polygons or disable depots/vehicles with Before vs After adaptation metrics.
- **Agents Architecture (`/agents`)**: Visual message-passing topology and filterable agent logic inspector.

---

## 2-Minute Live Demo Script

1. **0:00 – 0:20 (Landing & Value Prop)**: Open `/` to highlight the animated 6-agent Swarm topology and live metrics ticker. Click **Run Live Demo** (or open `/command-center`).
2. **0:20 – 0:50 (Autonomous Swarm & Debate)**: Watch the scripted disaster story unfold—flood cell expands, Priority-1 medical SOS arrives, **Route Safety** warns **Orchestrator** of a blocked bridge and proposes a safe detour, and vehicles animate along the rerouted polyline. Click **"Explain this decision"** on any Swarm Debate message to show inputs, rejected alternatives, and utility scores.
3. **0:50 – 1:15 (Disaster Time-Machine & Human-in-the-Loop)**: Scrub the bottom **Disaster Time-Machine** slider backward and forward to replay hazard spread. Switch Autonomy to `Assisted` and approve a pending high-risk dispatch in the Human-in-the-Loop modal.
4. **1:15 – 1:40 (Citizen SOS Offline & Multilingual)**: Navigate to `/sos`. Switch language to **Kannada** or **Hindi**, toggle **Test Offline Queue**, submit an SOS, show it saved in IndexedDB, then uncheck and click **Sync Queued SOS** to watch it appear in the live tracker.
5. **1:40 – 2:00 (What-If & Resilience Analytics)**: Visit `/simulator`, click the map to drop a new wildfire/flood hazard and show Before/After reroutes, then finish on `/analytics` to export the Incident PDF & CSV report.
