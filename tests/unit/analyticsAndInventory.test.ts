import { describe, expect, it } from 'vitest';
import { INITIAL_FACILITIES } from '@/data/facilities';
import {
  buildCategoryComparisonData,
  buildResilienceTimelineData,
  computeTimeSavedPct,
} from '@/lib/analyticsHelpers';
import {
  calculateRunwayHours,
  computeInventorySummary,
  filterFacilitiesByKind,
} from '@/lib/inventoryAnalytics';
import { createInitialSimulationState } from '@/lib/simulation';

describe('Inventory Analytics & Resilience Chart Helpers', () => {
  it('computes runway hours, facility kind filtering, and shortage/expiry summaries', () => {
    expect(calculateRunwayHours(240, 240)).toBe(24);
    expect(filterFacilitiesByKind(INITIAL_FACILITIES, 'all')).toHaveLength(25);
    expect(filterFacilitiesByKind(INITIAL_FACILITIES, 'shelter')).toHaveLength(10);

    const summary = computeInventorySummary(INITIAL_FACILITIES);
    expect(summary.criticalAlertsCount).toBeGreaterThan(0);
    expect(summary.expiryAlertsCount).toBeGreaterThan(0);
  });

  it('computes time-saved percentages, category comparisons, and trajectory points', () => {
    const boot = createInitialSimulationState('flash-flood');
    const savedPct = computeTimeSavedPct(boot.metrics);
    expect(savedPct).toBeGreaterThan(40);

    const comparison = buildCategoryComparisonData(boot.metrics.avgResponseTimeMin);
    expect(comparison).toHaveLength(5);
    expect(comparison[0].baselineMin).toBeGreaterThan(comparison[0].swarmMin);

    const trajectory = buildResilienceTimelineData(
      boot.metrics.livesReached,
      boot.metrics.resilienceScore
    );
    expect(trajectory).toHaveLength(8);
    expect(trajectory[7].livesReached).toBeGreaterThan(trajectory[0].livesReached);
  });
});

