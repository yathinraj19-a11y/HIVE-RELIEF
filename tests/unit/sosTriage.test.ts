import { describe, expect, it } from 'vitest';
import { computeUrgencyScore, INITIAL_SOS_EVENTS } from '@/data/sosEvents';
import { INITIAL_AGENT_STATES, needsTriage } from '@/lib/agents/swarmAgents';

describe('SOS Urgency Scoring & Needs Triage Agent', () => {
  it('scores critical medical/rescue requests higher than standard requests', () => {
    const critical = computeUrgencyScore(20, 8, 5, 10, 'medical');
    const standard = computeUrgencyScore(4, 0, 1, 0, 'water');

    expect(critical.score).toBeGreaterThan(standard.score);
    expect(critical.score).toBeLessThanOrEqual(100);
    expect(critical.breakdown.medicalScore).toBeGreaterThan(standard.breakdown.medicalScore);
    expect(critical.breakdown.vulnerabilityScore).toBeGreaterThan(0);
  });

  it('clamps urgency scores at 100 even for extreme inputs', () => {
    const extreme = computeUrgencyScore(300, 150, 5, 100, 'rescue');
    expect(extreme.score).toBe(100);
  });

  it('transitions pending SOS to triaged and escalates urgency over wait ticks', () => {
    const sample = INITIAL_SOS_EVENTS.slice(0, 6).map((s) => ({ ...s, createdTick: 0 }));
    const res = needsTriage.run({
      tick: 5,
      sosRequests: sample,
      prev: INITIAL_AGENT_STATES.triage,
    });

    expect(res.updatedSos.every((s) => s.status === 'triaged')).toBe(true);
    expect(res.updatedSos[0].urgencyBreakdown.waitTimeScore).toBe(3);
    expect(res.state.cycleCount).toBe(INITIAL_AGENT_STATES.triage.cycleCount + 1);
    expect(res.message?.fromAgent).toBe('triage');
  });
});

