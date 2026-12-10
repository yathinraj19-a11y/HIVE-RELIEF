import { EXPIRY_ALERT_DAYS, LOW_RUNWAY_HOURS } from '@/lib/constants';
import { SUPPLY_KEYS } from '@/lib/parsers';
import type { Facility, FacilityKind } from '@/types/swarm';

/**
 * Calculates estimated remaining hours before stock depletion at current daily burn.
 */
export function calculateRunwayHours(stock: number, dailyBurn: number): number {
  const burnPerHour = Math.max(0.5, dailyBurn / 24);
  return Math.round(stock / burnPerHour);
}

/**
 * Filters facilities by operational kind (`all`, `depot`, `warehouse`, `hospital`, `shelter`).
 */
export function filterFacilitiesByKind(
  facilities: Facility[],
  kind: 'all' | FacilityKind
): Facility[] {
  return kind === 'all' ? facilities : facilities.filter((f) => f.kind === kind);
}

/**
 * Computes aggregate shortage (<36h runway) and near-expiry (<=7d) counts across facilities.
 */
export function computeInventorySummary(facilities: Facility[]): {
  criticalAlertsCount: number;
  expiryAlertsCount: number;
} {
  let criticalAlertsCount = 0;
  let expiryAlertsCount = 0;

  for (const fac of facilities) {
    for (const sup of SUPPLY_KEYS) {
      if (calculateRunwayHours(fac.stock[sup], fac.dailyBurn[sup]) < LOW_RUNWAY_HOURS) {
        criticalAlertsCount++;
      }
      if (fac.expiryRiskDays[sup] <= EXPIRY_ALERT_DAYS) {
        expiryAlertsCount++;
      }
    }
  }

  return { criticalAlertsCount, expiryAlertsCount };
}

