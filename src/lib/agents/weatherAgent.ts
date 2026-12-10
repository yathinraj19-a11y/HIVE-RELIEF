import type { SwarmAgent } from '@/lib/agents/clock';
import { formatSimulationTime } from '@/lib/agents/clock';
import type { AgentState, HazardPolygon, SwarmDebateMessage, WeatherState } from '@/types/swarm';

/**
 * Weather Sentinel Agent: monitors live weather & expanding hazard polygons,
 * projecting T+25 minute corridor threats to Route Safety.
 */
export const weatherSentinel: SwarmAgent<
  { tick: number; weather: WeatherState; hazards: HazardPolygon[]; prev: AgentState },
  { state: AgentState; message?: SwarmDebateMessage }
> = {
  id: 'weather',
  name: 'Weather Sentinel Agent',
  run: ({ tick, weather, hazards, prev }) => {
    const active = hazards.filter((h) => h.active);
    const maxSev = active.reduce((m, h) => Math.max(m, h.severity), 0);
    const fastest = [...active].sort((a, b) => b.growthRateKmPerTick - a.growthRateKmPerTick)[0];

    const state: AgentState = {
      ...prev,
      status: active.length > 0 ? 'Acting' : 'Sensing',
      lastRunTick: tick,
      cycleCount: prev.cycleCount + 1,
      summary: `${active.length} active hazard cells • ${weather.condition}`,
      metrics: {
        activeHazards: active.length,
        maxSeverity: `${Math.round(maxSev * 100)}%`,
        windKmh: Math.round(weather.windSpeedKmh),
      },
      recentOutput: fastest
        ? `${fastest.name} expanding +${(fastest.growthRateKmPerTick * 10).toFixed(1)} km/hr.`
        : 'Atmospheric conditions nominal.',
    };

    const message: SwarmDebateMessage | undefined =
      tick % 3 === 1 && fastest
        ? {
            id: `msg-w-${tick}`,
            tick,
            timestamp: formatSimulationTime(tick),
            fromAgent: 'weather',
            toAgent: 'route',
            severity: maxSev > 0.8 ? 'warning' : 'info',
            category: 'hazard',
            message: `Weather Sentinel → Route Safety: ${fastest.name} expanding (${fastest.radiusKm.toFixed(2)} km radius, severity ${Math.round(fastest.severity * 100)}%). Projected corridor breach at T+25 min.`,
          }
        : undefined;

    return { state, message };
  },
};

