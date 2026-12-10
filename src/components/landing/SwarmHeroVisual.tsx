'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Bot, Boxes, CloudRain, Navigation, Truck, Users } from 'lucide-react';
import { Badge, Card } from '@/components/ui/primitives';

const AGENT_ORBIT = [
  { name: 'Weather Sentinel', icon: CloudRain, x: 18, y: 20, color: '#06b6d4' },
  { name: 'Fleet Tracker', icon: Truck, x: 82, y: 20, color: '#3b82f6' },
  { name: 'Inventory Scout', icon: Boxes, x: 14, y: 74, color: '#10b981' },
  { name: 'Needs Triage', icon: Users, x: 86, y: 74, color: '#ec4899' },
  { name: 'Route Safety', icon: Navigation, x: 50, y: 10, color: '#f59e0b' },
];

/**
 * Animated 6-agent Swarm topology visualization displayed in the Landing hero.
 */
export function SwarmHeroVisual() {
  return (
    <Card className="p-5 sm:p-6 relative overflow-hidden border-pink-500/20">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Live Swarm Topology
        </span>
        <Badge variant="info">Zero-Key Local + Gemini Ready</Badge>
      </div>

      <div
        role="img"
        aria-label="Diagram of 5 sensing agents connected to the central Swarm Orchestrator"
        className="relative h-72 sm:h-80 w-full rounded-xl bg-slate-950/90 border border-slate-800 overflow-hidden"
      >
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {AGENT_ORBIT.map((a, idx) => (
            <motion.line
              key={a.name}
              x1={a.x}
              y1={a.y}
              x2={50}
              y2={52}
              stroke={a.color}
              strokeWidth="0.6"
              strokeDasharray="2 2"
              initial={{ opacity: 0.35 }}
              animate={{ opacity: [0.35, 0.95, 0.35] }}
              transition={{ duration: 2.2, repeat: Infinity, delay: idx * 0.35 }}
            />
          ))}
        </svg>

        <div className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
          <motion.div
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.4, repeat: Infinity }}
            className="w-16 h-16 rounded-2xl hive-gradient-bg flex items-center justify-center shadow-lg shadow-pink-500/40 border border-white/30"
          >
            <Bot className="w-8 h-8 text-white" aria-hidden="true" />
          </motion.div>
          <span className="mt-1.5 text-[11px] font-bold text-white bg-slate-900/90 px-2 py-0.5 rounded-full border border-pink-500/40">
            Orchestrator
          </span>
        </div>

        {AGENT_ORBIT.map((agent) => {
          const Icon = agent.icon;
          return (
            <div
              key={agent.name}
              style={{ left: `${agent.x}%`, top: `${agent.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-10"
            >
              <div
                style={{ borderColor: agent.color }}
                className="w-10 h-10 rounded-xl bg-slate-900/95 border-2 flex items-center justify-center shadow-md"
              >
                <Icon className="w-4 h-4" style={{ color: agent.color }} aria-hidden="true" />
              </div>
              <span className="mt-1 text-[10px] font-semibold text-slate-200 whitespace-nowrap bg-slate-950/85 px-1.5 py-0.5 rounded">
                {agent.name}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 rounded-lg bg-slate-900/80 border border-slate-800 px-3 py-2 text-[11px] font-mono-code text-slate-300 flex items-center justify-between gap-2">
        <span className="truncate">
          Route Safety → Orchestrator: Avoided Bellandur Flood (+9m, risk 0.14)
        </span>
        <span className="text-emerald-400 shrink-0">● LIVE</span>
      </div>
    </Card>
  );
}

