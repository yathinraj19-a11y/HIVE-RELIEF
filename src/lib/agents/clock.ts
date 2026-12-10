import { MINUTES_PER_TICK, SIM_BASE_MINUTES } from '@/lib/constants';
import type { AgentId } from '@/types/swarm';

/**
 * Generic contract implemented by every specialized Swarm agent module.
 */
export interface SwarmAgent<TInput, TOutput> {
  id: AgentId;
  name: string;
  run: (input: TInput) => TOutput;
}

/**
 * Formats a simulation tick offset into an operational HH:MM timestamp string.
 * @param tick Discrete simulation tick.
 * @returns Formatted 24-hour clock string.
 */
export function formatSimulationTime(tick: number): string {
  const baseMin = SIM_BASE_MINUTES + tick * MINUTES_PER_TICK;
  const hh = String(Math.floor(baseMin / 60) % 24).padStart(2, '0');
  const mm = String(baseMin % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

