import type { SwarmMetrics } from '@/types/swarm';

export interface CategoryComparisonPoint {
  category: string;
  swarmMin: number;
  baselineMin: number;
}

export interface TimelineTrajectoryPoint {
  time: string;
  livesReached: number;
  resilience: number;
}

/**
 * Computes percentage time saved by the Swarm vs static no-swarm dispatch baseline.
 */
export function computeTimeSavedPct(metrics: SwarmMetrics): number {
  const diff = metrics.baselineResponseTimeMin - metrics.avgResponseTimeMin;
  return Math.round((diff / Math.max(1, metrics.baselineResponseTimeMin)) * 100);
}

/**
 * Builds per-category Swarm vs no-swarm baseline response time comparison data.
 */
export function buildCategoryComparisonData(avgResponseTimeMin: number): CategoryComparisonPoint[] {
  return [
    { category: 'Medical', swarmMin: Math.max(6, Math.round(avgResponseTimeMin * 0.78)), baselineMin: Math.round(avgResponseTimeMin * 2.15) },
    { category: 'Rescue', swarmMin: Math.max(8, Math.round(avgResponseTimeMin * 0.9)), baselineMin: Math.round(avgResponseTimeMin * 2.45) },
    { category: 'Water', swarmMin: Math.max(9, Math.round(avgResponseTimeMin * 1.05)), baselineMin: Math.round(avgResponseTimeMin * 2.3) },
    { category: 'Food', swarmMin: Math.max(10, Math.round(avgResponseTimeMin * 1.1)), baselineMin: Math.round(avgResponseTimeMin * 2.25) },
    { category: 'Shelter', swarmMin: Math.max(9, Math.round(avgResponseTimeMin * 0.95)), baselineMin: Math.round(avgResponseTimeMin * 2.1) },
  ];
}

/**
 * Builds cumulative lives reached and resilience trajectory points over simulation intervals.
 */
export function buildResilienceTimelineData(
  livesReached: number,
  resilienceScore: number
): TimelineTrajectoryPoint[] {
  return Array.from({ length: 8 }, (_, idx) => ({
    time: `T+${idx * 4}m`,
    livesReached: Math.round(livesReached * (0.22 + idx * 0.11)),
    resilience: Math.min(99, Math.max(55, resilienceScore - (7 - idx) * 4)),
  }));
}

