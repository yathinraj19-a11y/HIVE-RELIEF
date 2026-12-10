import { describe, expect, it } from 'vitest';
import {
  ASSISTED_RISK_THRESHOLD,
  DETERMINISTIC_MODEL_ID,
  HAZARD_BLOCK_SEVERITY,
} from '@/lib/constants';
import { getErrorMessage, SwarmError } from '@/lib/errors';
import { describeUrgency } from '@/lib/urgency';

describe('Shared Constants, Error Helpers, and Urgency Descriptors', () => {
  it('exposes consistent threshold constants', () => {
    expect(ASSISTED_RISK_THRESHOLD).toBe(0.45);
    expect(HAZARD_BLOCK_SEVERITY).toBe(0.7);
    expect(DETERMINISTIC_MODEL_ID).toBe('deterministic-swarm-v2');
  });

  it('constructs SwarmError and extracts safe messages from unknown values', () => {
    const err = new SwarmError('TEST_CODE', 'Telemetry timeout', { status: 504 });
    expect(err.name).toBe('SwarmError');
    expect(err.code).toBe('TEST_CODE');
    expect(getErrorMessage(err)).toBe('Telemetry timeout');
    expect(getErrorMessage('Plain failure')).toBe('Plain failure');
    expect(getErrorMessage(42, 'Fallback msg')).toBe('Fallback msg');
  });

  it('maps SOS urgency scores to non-color accessible tiers', () => {
    expect(describeUrgency(92)).toMatchObject({
      variant: 'critical',
      tierName: 'CRITICAL',
      markerText: '▲ CRITICAL (92)',
    });
    expect(describeUrgency(64)).toMatchObject({
      variant: 'warning',
      tierName: 'ELEVATED',
      markerText: '◆ ELEVATED (64)',
    });
    expect(describeUrgency(30)).toMatchObject({
      variant: 'info',
      tierName: 'STANDARD',
      markerText: '● STANDARD (30)',
    });
  });
});

