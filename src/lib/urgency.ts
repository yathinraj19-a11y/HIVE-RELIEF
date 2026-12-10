import {
  URGENCY_CRITICAL_THRESHOLD,
  URGENCY_ELEVATED_THRESHOLD,
} from '@/lib/constants';

export type UrgencyVariant = 'critical' | 'warning' | 'info';

export interface UrgencyDescriptor {
  variant: UrgencyVariant;
  symbol: string;
  tierName: string;
  markerText: string;
  scoreOutOf100Text: string;
}

/**
 * Computes consistent non-color symbol, tier name, and badge variant metadata
 * for a given 0–100 SOS urgency score.
 * @param score SOS urgency score from 0 to 100.
 * @returns Structured `UrgencyDescriptor` for accessible UI badges and tables.
 */
export function describeUrgency(score: number): UrgencyDescriptor {
  if (score >= URGENCY_CRITICAL_THRESHOLD) {
    return {
      variant: 'critical',
      symbol: '▲',
      tierName: 'CRITICAL',
      markerText: `▲ CRITICAL (${score})`,
      scoreOutOf100Text: `▲ CRITICAL (${score}/100)`,
    };
  }
  if (score >= URGENCY_ELEVATED_THRESHOLD) {
    return {
      variant: 'warning',
      symbol: '◆',
      tierName: 'ELEVATED',
      markerText: `◆ ELEVATED (${score})`,
      scoreOutOf100Text: `◆ ELEVATED (${score}/100)`,
    };
  }
  return {
    variant: 'info',
    symbol: '●',
    tierName: 'STANDARD',
    markerText: `● STANDARD (${score})`,
    scoreOutOf100Text: `● STANDARD (${score}/100)`,
  };
}

