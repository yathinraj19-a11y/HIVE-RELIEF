'use client';

import { useMemo, useState } from 'react';
import { ArrowRight, Bot, Cpu, MessageSquare, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';
import { useSwarmStore } from '@/store/useSwarmStore';
import type { AgentId } from '@/types/swarm';

/**
 * Swarm Intelligence Architecture page inspecting the 6-agent pipeline and live message flow.
 */
export default function AgentsArchitecturePage() {
  const [selectedAgent, setSelectedAgent] = useState<'all' | AgentId>('all');
  const agents = useSwarmStore((s) => s.agents);
  const debateMessages = useSwarmStore((s) => s.debateMessages);
  const openExplanation = useSwarmStore((s) => s.openExplanation);

  const agentList = Object.values(agents);

  const filteredMessages = useMemo(() => {
    const rev = [...debateMessages].reverse();
    if (selectedAgent === 'all') return rev.slice(0, 20);
    return rev
      .filter((m) => m.fromAgent === selectedAgent || m.toAgent === selectedAgent)
      .slice(0, 20);
  }, [debateMessages, selectedAgent]);

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="info">
            <Cpu className="w-3 h-3" /> Multi-Agent Architecture
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Swarm Intelligence Topology &amp; Reasoning Engine
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Pluggable Agent interface: uses Gemini API when GEMINI_API_KEY is configured, or deterministic rule-based reasoning with zero keys.
          </p>
        </div>
      </div>

      {/* Swarm Communication Flow Diagram */}
      <Card className="p-5 space-y-4">
        <h2 className="font-display font-bold text-base">Collaborative Message-Passing Pipeline</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2.5 items-stretch">
          {agentList.map((ag, idx) => (
            <div key={ag.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedAgent(selectedAgent === ag.id ? 'all' : ag.id)}
                className={`flex-1 h-full text-left rounded-xl border p-3 transition-all cursor-pointer ${
                  selectedAgent === ag.id
                    ? 'border-pink-500 bg-pink-500/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: ag.color }}
                  />
                  <Badge variant="outline" className="text-[10px]">
                    {ag.status}
                  </Badge>
                </div>
                <div className="font-display font-bold text-xs mt-2">{ag.shortName}</div>
                <div className="text-[11px] text-slate-500 mt-0.5">Cycles: {ag.cycleCount}</div>
              </button>
              {idx < agentList.length - 1 && (
                <ArrowRight className="w-4 h-4 text-slate-400 hidden lg:block shrink-0" />
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* 6 Agent Logic Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {agentList.map((ag) => (
          <Card key={ag.id} className="p-5 space-y-3 flex flex-col">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
                  style={{ backgroundColor: ag.color }}
                >
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm">{ag.name}</h3>
                  <p className="text-[11px] text-slate-500">{ag.role}</p>
                </div>
              </div>
              <Badge
                variant={
                  ag.status === 'Acting'
                    ? 'critical'
                    : ag.status === 'Reasoning'
                      ? 'warning'
                      : 'info'
                }
              >
                {ag.status}
              </Badge>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {ag.logicDescription}
            </p>

            <div className="grid grid-cols-3 gap-2 pt-1">
              {Object.entries(ag.metrics).map(([k, v]) => (
                <div
                  key={k}
                  className="rounded-lg bg-slate-100 dark:bg-slate-900/70 p-2 text-center"
                >
                  <div className="text-[10px] uppercase text-slate-500 truncate">{k}</div>
                  <div className="font-mono-code font-bold text-xs mt-0.5">{v}</div>
                </div>
              ))}
            </div>

            <div className="mt-auto rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 text-xs bg-slate-50/50 dark:bg-slate-950/50">
              <span className="font-bold text-pink-500">Latest Output: </span>
              {ag.recentOutput}
            </div>
          </Card>
        ))}
      </div>

      {/* Live Inter-Agent Message Flow */}
      <Card className="p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display font-bold text-base flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-amber-500" />
            Live Inter-Agent Message Flow
          </h2>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedAgent('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                selectedAgent === 'all'
                  ? 'hive-gradient-bg text-white'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              All Agents
            </button>
            {agentList.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedAgent(a.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  selectedAgent === a.id
                    ? 'hive-gradient-bg text-white'
                    : 'bg-slate-200 dark:bg-slate-800'
                }`}
              >
                {a.shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
          {filteredMessages.map((m) => {
            const explanation = m.explanation;
            return (
              <div
                key={m.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      {m.fromAgent.toUpperCase()} → {String(m.toAgent).toUpperCase()}
                    </Badge>
                    <span className="font-mono-code text-slate-400">
                      T+{m.tick * 2}m • {m.timestamp}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200">{m.message}</p>
                </div>
                {explanation && (
                  <button
                    type="button"
                    onClick={() => openExplanation(explanation)}
                    className="inline-flex items-center gap-1 text-pink-500 font-semibold hover:underline shrink-0 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Explain
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

