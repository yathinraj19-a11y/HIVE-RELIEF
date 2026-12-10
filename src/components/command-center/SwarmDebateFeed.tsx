'use client';

import { MessageSquare, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';
import type { DecisionExplanation, SwarmDebateMessage } from '@/types/swarm';

function severityLabel(severity: SwarmDebateMessage['severity'], category: string): string {
  const prefix =
    severity === 'critical' ? '▲' : severity === 'warning' ? '◆' : severity === 'success' ? '✓' : '●';
  return `${prefix} ${category}`;
}

interface SwarmDebateFeedProps {
  messages: SwarmDebateMessage[];
  totalCount: number;
  onExplain: (explanation: DecisionExplanation) => void;
}

/**
 * Live agent-to-agent negotiation and conflict resolution feed with Explainability triggers.
 */
export function SwarmDebateFeed({ messages, totalCount, onExplain }: SwarmDebateFeedProps) {
  return (
    <Card className="p-3 flex-1 flex flex-col min-h-[280px]">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
          <MessageSquare className="w-4 h-4 text-amber-500" aria-hidden="true" />
          Swarm Debate Feed
        </h2>
        <Badge variant="outline">{totalCount} msgs</Badge>
      </div>
      <div className="flex-1 max-h-[320px] overflow-y-auto space-y-2 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No swarm messages recorded yet.
          </p>
        ) : (
          messages.map((m) => {
            const explanation = m.explanation;
            return (
              <div
                key={m.id}
                className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5 text-xs bg-slate-50/70 dark:bg-slate-900/50"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <Badge
                    variant={
                      m.severity === 'critical'
                        ? 'critical'
                        : m.severity === 'warning'
                          ? 'warning'
                          : m.severity === 'success'
                            ? 'success'
                            : 'info'
                    }
                    className="text-[10px]"
                  >
                    {severityLabel(m.severity, m.category)}
                  </Badge>
                  <span className="text-[10px] font-mono-code text-slate-400">
                    T+{m.tick * 2}m • {m.timestamp}
                  </span>
                </div>
                <p className="text-slate-700 dark:text-slate-200 leading-snug">{m.message}</p>
                {explanation && (
                  <button
                    type="button"
                    onClick={() => onExplain(explanation)}
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-pink-500 hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" aria-hidden="true" /> Explain this decision
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}

