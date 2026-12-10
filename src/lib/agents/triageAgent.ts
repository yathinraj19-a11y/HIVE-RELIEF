import { computeUrgencyScore } from '@/data/sosEvents';
import type { SwarmAgent } from '@/lib/agents/clock';
import { formatSimulationTime } from '@/lib/agents/clock';
import { URGENCY_CRITICAL_THRESHOLD } from '@/lib/constants';
import type { AgentState, SOSRequest, SwarmDebateMessage } from '@/types/swarm';

/**
 * Needs Triage Agent: scores active SOS requests (0-100) using explainable factors
 * and elevates Priority-1 clusters to the Orchestrator.
 */
export const needsTriage: SwarmAgent<
  { tick: number; sosRequests: SOSRequest[]; prev: AgentState },
  { state: AgentState; updatedSos: SOSRequest[]; message?: SwarmDebateMessage }
> = {
  id: 'triage',
  name: 'Needs Triage Agent',
  run: ({ tick, sosRequests, prev }) => {
    const activeList: SOSRequest[] = [];
    const updatedSos = sosRequests.map((sos) => {
      if (sos.createdTick > tick || sos.status === 'fulfilled') return sos;
      const waitTicks = Math.max(0, tick - sos.createdTick);
      const { score, breakdown } = computeUrgencyScore(
        sos.peopleCount,
        sos.vulnerableCount,
        sos.medicalSeverity,
        waitTicks,
        sos.category
      );
      const nextStatus = sos.status === 'pending' ? 'triaged' : sos.status;
      const updated: SOSRequest = { ...sos, urgencyScore: score, urgencyBreakdown: breakdown, status: nextStatus };
      activeList.push(updated);
      return updated;
    });

    const waiting = activeList
      .filter((s) => s.status === 'triaged' || s.status === 'pending')
      .sort((a, b) => b.urgencyScore - a.urgencyScore);

    const top = waiting[0];
    const criticalCount = waiting.filter((s) => s.urgencyScore >= URGENCY_CRITICAL_THRESHOLD).length;

    const state: AgentState = {
      ...prev,
      status: waiting.length > 0 ? 'Reasoning' : 'Idle',
      lastRunTick: tick,
      cycleCount: prev.cycleCount + 1,
      summary: `${waiting.length} waiting SOS • ${criticalCount} critical (>=${URGENCY_CRITICAL_THRESHOLD})`,
      metrics: { waitingSos: waiting.length, criticalCount, topScore: top?.urgencyScore ?? 0 },
      recentOutput: top
        ? `Top priority: ${top.id} (${top.category}, score ${top.urgencyScore}/100, ${top.peopleCount} people).`
        : 'All active SOS requests assigned or fulfilled.',
    };

    const message: SwarmDebateMessage | undefined =
      tick % 4 === 1 && top
        ? {
            id: `msg-t-${tick}`,
            tick,
            timestamp: formatSimulationTime(tick),
            fromAgent: 'triage',
            toAgent: 'orchestrator',
            severity: top.urgencyScore >= 80 ? 'critical' : 'info',
            category: 'triage',
            message: `Needs Triage → Orchestrator: ${top.id} scored ${top.urgencyScore}/100 (${top.peopleCount} people, ${top.vulnerableCount} vulnerable, ${top.category}). Requesting immediate dispatch.`,
          }
        : undefined;

    return { state, updatedSos, message };
  },
};

