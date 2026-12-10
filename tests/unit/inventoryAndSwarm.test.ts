import { describe, expect, it } from 'vitest';
import { INITIAL_FACILITIES } from '@/data/facilities';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import { INITIAL_SOS_EVENTS } from '@/data/sosEvents';
import { INITIAL_VEHICLES } from '@/data/vehicles';
import {
  fleetTracker,
  INITIAL_AGENT_STATES,
  inventoryScout,
  runSwarmCycle,
  weatherSentinel,
} from '@/lib/agents/swarmAgents';
import { buildHazardsForPreset } from '@/lib/simulation';
import type { WeatherState } from '@/types/swarm';

const TEST_WEATHER: WeatherState = {
  temperatureC: 23.0,
  windSpeedKmh: 48,
  precipitationMm: 62,
  humidityPct: 95,
  condition: 'Heavy Rain & Flood Watch',
  source: 'simulated',
  fetchedAt: 'Test',
};

describe('Inventory Matching, Sensing Agents & Orchestrator Dispatch Logic', () => {
  it('flags shelters below 36h stock runway and creates non-duplicate restock orders', () => {
    const facilities = INITIAL_FACILITIES.map((f) => ({ ...f, stock: { ...f.stock } }));
    const first = inventoryScout.run({
      tick: 2,
      facilities,
      existingRestocks: [],
      prev: INITIAL_AGENT_STATES.inventory,
    });

    expect(first.restocks.length).toBeGreaterThan(0);
    expect(first.message?.fromAgent).toBe('inventory');

    // Second pass with existingRestocks should not duplicate same queued restock
    const second = inventoryScout.run({
      tick: 3,
      facilities,
      existingRestocks: first.restocks,
      prev: first.state,
    });
    expect(second.restocks.length).toBe(0);
  });

  it('emits low-fuel fleet warnings and weather polygon alerts', () => {
    const vehicles = INITIAL_VEHICLES.map((v, i) =>
      i === 0 ? { ...v, fuelPct: 22 } : { ...v }
    );
    const fleetRes = fleetTracker.run({
      tick: 2,
      vehicles,
      prev: INITIAL_AGENT_STATES.fleet,
    });
    expect(fleetRes.message?.fromAgent).toBe('fleet');
    expect(fleetRes.state.metrics.lowFuel).toBe(1);

    const hazards = buildHazardsForPreset(SCENARIO_PRESETS[0]);
    const weatherRes = weatherSentinel.run({
      tick: 1,
      weather: TEST_WEATHER,
      hazards,
      prev: INITIAL_AGENT_STATES.weather,
    });
    expect(weatherRes.message?.toAgent).toBe('route');
  });

  it('does not auto-dispatch in manual autonomy mode', () => {
    const out = runSwarmCycle({
      tick: 1,
      autonomyLevel: 'manual',
      weather: TEST_WEATHER,
      hazards: buildHazardsForPreset(SCENARIO_PRESETS[0]),
      vehicles: INITIAL_VEHICLES.map((v) => ({ ...v })),
      facilities: INITIAL_FACILITIES.map((f) => ({ ...f, stock: { ...f.stock } })),
      sosRequests: INITIAL_SOS_EVENTS.map((s) => ({ ...s })),
      orders: [],
      restockOrders: [],
      agents: INITIAL_AGENT_STATES,
    });

    expect(out.newOrders).toHaveLength(0);
  });

  it('gates high-urgency/risk dispatches in assisted mode and auto-dispatches in autonomous mode', () => {
    const hazards = buildHazardsForPreset(SCENARIO_PRESETS[0]);
    const sosList = INITIAL_SOS_EVENTS.slice(0, 5).map((s, idx) => ({
      ...s,
      createdTick: 0,
      category: idx === 0 ? ('medical' as const) : s.category,
      peopleCount: idx === 0 ? 35 : s.peopleCount,
      vulnerableCount: idx === 0 ? 15 : s.vulnerableCount,
      medicalSeverity: idx === 0 ? 5 : s.medicalSeverity,
    }));

    const assisted = runSwarmCycle({
      tick: 1,
      autonomyLevel: 'assisted',
      weather: TEST_WEATHER,
      hazards,
      vehicles: INITIAL_VEHICLES.map((v) => ({ ...v })),
      facilities: INITIAL_FACILITIES.map((f) => ({ ...f, stock: { ...f.stock } })),
      sosRequests: sosList,
      orders: [],
      restockOrders: [],
      agents: INITIAL_AGENT_STATES,
      maxNewDispatches: 2,
    });

    expect(assisted.newOrders.length).toBeGreaterThan(0);
    expect(assisted.newOrders.some((o) => o.status === 'pending_approval')).toBe(true);
    expect(assisted.newOrders[0].explanation.alternatives.length).toBeGreaterThan(0);

    const autonomous = runSwarmCycle({
      tick: 1,
      autonomyLevel: 'autonomous',
      weather: TEST_WEATHER,
      hazards,
      vehicles: INITIAL_VEHICLES.map((v) => ({ ...v })),
      facilities: INITIAL_FACILITIES.map((f) => ({ ...f, stock: { ...f.stock } })),
      sosRequests: sosList,
      orders: [],
      restockOrders: [],
      agents: INITIAL_AGENT_STATES,
      maxNewDispatches: 2,
    });

    expect(autonomous.newOrders.length).toBeGreaterThan(0);
    expect(autonomous.newOrders.every((o) => o.status === 'in_transit')).toBe(true);
  });
});

