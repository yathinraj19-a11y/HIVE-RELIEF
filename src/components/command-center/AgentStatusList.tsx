'use client';

import React from 'react';
import { Bot } from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';
import { AgentState, AgentStatus } from '@/types/swarm';

function statusMarker(status: AgentStatus): string {
  switch (status) {
    case 'Acting':
      return '▲ Acting';
    case 'Reasoning':
      return '◆ Reasoning';
    case 'Sensing':
      return '● Sensing';
    case 'Idle':
      return '○ Idle';
  }
}

interface AgentStatusListProps {
  agents: AgentState[];
  tick: number;
}

/**
 * Displays live telemetry cards and status badges for all 6 specialized Swarm agents.
 */
export function AgentStatusList({ agents, tick }: AgentStatusListProps) {
  return (
    <Card className="p-3 space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
          <Bot className="w-4 h-4 text-pink-500" aria-hidden="true" />
          Swarm Agents ({agents.length})
        </h2>
        <span className="text-[11px] font-mono-code text-slate-400">Tick #{tick}</span>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Swarm agents status list"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-[260px] overflow-y-auto pr-1"
      >
        {agents.map((ag) => (
          <div
            key={ag.id}
            data-testid={`agent-card-${ag.id}`}
            className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2 bg-slate-50/70 dark:bg-slate-900/60"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: ag.color }}
                  aria-hidden="true"
                />
                {ag.shortName}
              </span>
              <Badge
                variant={
                  ag.status === 'Acting'
                    ? 'critical'
                    : ag.status === 'Reasoning'
                      ? 'warning'
                      : ag.status === 'Sensing'
                        ? 'info'
                        : 'default'
                }
                className="text-[10px] px-2 py-0"
              >
                {statusMarker(ag.status)}
              </Badge>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
              {ag.recentOutput}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}

