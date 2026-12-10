# HIVE RELIEF — Autonomous Emergency Response & Supply Chain Logistics Swarm

[![CI](https://github.com/yathinraj19-a11y/HIVE-RELIEF/actions/workflows/ci.yml/badge.svg)](https://github.com/yathinraj19-a11y/HIVE-RELIEF/actions/workflows/ci.yml)
![Unit & Component Tests](https://img.shields.io/badge/unit%20%26%20component-25%20passing-brightgreen)
![Playwright E2E + Axe](https://img.shields.io/badge/e2e%20%2B%20axe-5%20passing-brightgreen)
![Core Coverage](https://img.shields.io/badge/core%20coverage-94%25%20stmts%20%7C%2096%25%20lines-brightgreen)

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

## Testing

HIVE RELIEF includes unit tests, React Testing Library component tests, V8 coverage enforcement (`80%+` thresholds on `/lib`, `/agents`, `/store`), and Playwright E2E + `@axe-core/playwright` WCAG 2.1 AA accessibility checks.

```bash
# Run unit & component tests once
npm test

# Run unit & component tests in watch mode
npm run test:watch

# Run tests with V8 coverage report (writes /coverage)
npm run test:coverage

# Build production app and run Playwright E2E + Axe accessibility tests
npm run build
npm run test:e2e
```

Other quality & formatting checks:
```bash
npm run lint         # ESLint (--max-warnings=0)
npm run type-check   # TypeScript strict check (tsc --noEmit)
npm run format:check # Prettier formatting check
```

Every push and pull request to `main` automatically runs lint, type-check, Vitest coverage, production build, and Playwright E2E + Axe tests via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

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
1. **Weather Sentinel Agent** (`src/lib/agents/sensingAgents.ts`): Monitors Open-Meteo telemetry and simulated disaster cells (flood, cyclone, earthquake, wildfire, monsoon), projecting T+25 min polygon expansion vectors.
2. **Fleet Tracker Agent**: Tracks 32 vehicles (12 heavy trucks, 10 rapid vans, 5 amphibious boats, 5 medical drones) with GPS coordinates, fuel reserves, payload capacity, and terrain matching.
3. **Inventory Scout Agent**: Audits 15 depots/warehouses/hospitals and 10 shelters across 6 commodities (`water`, `food`, `medicine`, `blankets`, `fuel`, `medical_kits`), computing hours-to-depletion, expiry risks, and automated restock orders.
4. **Needs Triage Agent**: Scores citizen SOS requests (0–100) using explainable factors: people affected (25%), vulnerable citizens (25%), medical severity (35%), and wait-time escalation (15%).
5. **Route Safety Agent** (`src/lib/routing.ts`): Executes hazard-penalized A* pathfinding on the 36-node road network (`src/data/roadNetwork.ts`) and triggers mid-transit auto-rerouting when hazards intersect active routes.
6. **Orchestrator (Dispatcher) Agent** (`src/lib/agents/orchestratorAgent.ts`): Matches needs → depots → vehicles → routes, resolves inter-agent conflicts in the **Swarm Debate** feed, attaches **"Explain this"** decision payloads, and escalates risky dispatches (`>= 0.45` risk or Priority-1 medical) for Human-in-the-Loop approval.

---

## Accessibility & Security
- **WCAG 2.1 AA**: Skip-to-content link, visible `:focus-visible` outlines, keyboard-accessible scrollable regions, ARIA labels on icon buttons and map controls, `prefers-reduced-motion` support (`MotionConfig reducedMotion="user"`), non-color urgency symbols (`▲ CRITICAL`, `◆ ELEVATED`, `● STANDARD`), and a live **Table View** alternative to the map in Command Center.
- **Security**: All form inputs and `/api/agent-reason` payloads are validated and sanitized with Zod (`src/lib/validation.ts`), security headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) are enforced in `next.config.ts`, and `.env*` secrets are strictly gitignored.

---

## 2-Minute Live Demo Script

1. **0:00 – 0:20 (Landing & Value Prop)**: Open `/` to highlight the animated 6-agent Swarm topology and live metrics ticker. Click **Run Live Demo** (or open `/command-center`).
2. **0:20 – 0:50 (Autonomous Swarm & Debate)**: Watch the scripted disaster story unfold—flood cell expands, Priority-1 medical SOS arrives, **Route Safety** warns **Orchestrator** of a blocked bridge and proposes a safe detour, and vehicles animate along the rerouted polyline. Click **"Explain this decision"** on any Swarm Debate message to show inputs, rejected alternatives, and utility scores.
3. **0:50 – 1:15 (Disaster Time-Machine & Human-in-the-Loop)**: Scrub the bottom **Disaster Time-Machine** slider backward and forward to replay hazard spread. Switch Autonomy to `Assisted` and approve a pending high-risk dispatch in the Human-in-the-Loop modal.
4. **1:15 – 1:40 (Citizen SOS Offline & Multilingual)**: Navigate to `/sos`. Switch language to **Kannada** or **Hindi**, toggle **Test Offline Queue**, submit an SOS, show it saved in IndexedDB, then uncheck and click **Sync Queued SOS** to watch it appear in the live tracker.
5. **1:40 – 2:00 (What-If & Resilience Analytics)**: Visit `/simulator`, click the map to drop a new wildfire/flood hazard and show Before/After reroutes, then finish on `/analytics` to export the Incident PDF & CSV report.
