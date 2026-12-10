'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  Boxes,
  CloudRain,
  Navigation,
  Play,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { startScriptedDemo } from '@/lib/demoRunner';
import { useSwarmStore } from '@/store/useSwarmStore';

const AGENT_ORBIT = [
  { name: 'Weather Sentinel', icon: CloudRain, x: 18, y: 20, color: '#06b6d4' },
  { name: 'Fleet Tracker', icon: Truck, x: 82, y: 20, color: '#3b82f6' },
  { name: 'Inventory Scout', icon: Boxes, x: 14, y: 74, color: '#10b981' },
  { name: 'Needs Triage', icon: Users, x: 86, y: 74, color: '#ec4899' },
  { name: 'Route Safety', icon: Navigation, x: 50, y: 10, color: '#f59e0b' },
];

export default function LandingPage() {
  const router = useRouter();
  const metrics = useSwarmStore((s) => s.metrics);
  const vehicles = useSwarmStore((s) => s.vehicles);
  const facilities = useSwarmStore((s) => s.facilities);

  const handleRunDemo = () => {
    router.push('/command-center');
    startScriptedDemo();
  };

  return (
    <div className="flex-1 flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80 py-12 sm:py-20 px-4 sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-gradient-to-tr from-pink-500/20 via-amber-500/15 to-cyan-500/10 blur-3xl"
        />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center relative">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="critical">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                Autonomous Disaster Ops Grid
              </Badge>
              <Badge variant="outline">6-Agent Collaborative Swarm</Badge>
              <Badge variant="success">Offline-First PWA</Badge>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.06]">
              Coordinate Disaster Relief at{' '}
              <span className="hive-gradient-text">Swarm Speed.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              <strong>HIVE RELIEF</strong> unites six specialized AI agents that continuously sense
              live weather, track multi-modal rescue fleets, audit depot &amp; hospital supplies,
              triage citizen SOS signals, and compute hazard-safe A* routes—cutting relief response
              times by over 55%.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link href="/command-center">
                <Button size="lg" variant="primary">
                  Open Command Center
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/sos">
                <Button size="lg" variant="outline">
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                  Citizen SOS Portal
                </Button>
              </Link>
              <Button size="lg" variant="secondary" onClick={handleRunDemo}>
                <Play className="w-4 h-4 fill-current text-pink-500" />
                Run Live Demo
              </Button>
            </div>
          </motion.div>

          {/* Right Animated Swarm Network Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <Card className="p-5 sm:p-6 relative overflow-hidden border-pink-500/20">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Live Swarm Topology
                </span>
                <Badge variant="info">Zero-Key Local + Gemini Ready</Badge>
              </div>

              <div className="relative h-72 sm:h-80 w-full rounded-xl bg-slate-950/90 border border-slate-800 overflow-hidden">
                {/* Connection Lines */}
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

                {/* Central Orchestrator */}
                <div className="absolute left-1/2 top-[52%] -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center">
                  <motion.div
                    animate={{ scale: [1, 1.08, 1] }}
                    transition={{ duration: 2.4, repeat: Infinity }}
                    className="w-16 h-16 rounded-2xl hive-gradient-bg flex items-center justify-center shadow-lg shadow-pink-500/40 border border-white/30"
                  >
                    <Bot className="w-8 h-8 text-white" />
                  </motion.div>
                  <span className="mt-1.5 text-[11px] font-bold text-white bg-slate-900/90 px-2 py-0.5 rounded-full border border-pink-500/40">
                    Orchestrator
                  </span>
                </div>

                {/* Orbiting Agents */}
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
                        <Icon className="w-4 h-4" style={{ color: agent.color }} />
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
                <span className="text-emerald-400 shrink-0">LIVE</span>
              </div>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Live Stats Ticker */}
      <section className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-[#0b101b] py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Lives Reached', value: metrics.livesReached.toLocaleString(), accent: 'text-pink-500' },
            { label: 'Avg Swarm ETA', value: `${metrics.avgResponseTimeMin} min`, accent: 'text-emerald-500' },
            { label: 'No-Swarm Baseline', value: `${metrics.baselineResponseTimeMin} min`, accent: 'text-slate-400' },
            { label: 'Supply Coverage', value: `${metrics.supplyCoveragePct}%`, accent: 'text-amber-500' },
            { label: 'Active Fleet / Hubs', value: `${vehicles.length} / ${facilities.length}`, accent: 'text-sky-500' },
            { label: 'Resilience Score', value: `${metrics.resilienceScore}/100`, accent: 'hive-gradient-text' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl glass-panel p-3.5 text-center sm:text-left">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {stat.label}
              </div>
              <div className={`font-display text-2xl font-bold mt-1 ${stat.accent}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="py-14 px-4 sm:px-6 max-w-7xl mx-auto w-full space-y-8">
        <div className="max-w-2xl">
          <Badge variant="warning">How The Swarm Operates</Badge>
          <h2 className="font-display text-2xl sm:text-3xl font-bold mt-2">
            Six Specialized Agents. Transparent Debate. Human Control.
          </h2>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 mt-2">
            Instead of brittle static spreadsheets, each disaster logistics domain runs an autonomous
            agent that publishes proposals, negotiates conflicts, and exposes explainable reasoning.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              title: '1. Weather Sentinel',
              icon: CloudRain,
              desc: 'Ingests live Open-Meteo conditions or simulated disasters to forecast expanding hazard polygons at T+25 min.',
            },
            {
              title: '2. Fleet Tracker',
              icon: Truck,
              desc: 'Monitors 32 trucks, vans, amphibious boats, and medical drones with live fuel, capacity, and terrain matching.',
            },
            {
              title: '3. Inventory Scout',
              icon: Boxes,
              desc: 'Tracks 25 depots, hospitals, and shelters for water, food, and medicine depletion runway and expiry alerts.',
            },
            {
              title: '4. Needs Triage',
              icon: Users,
              desc: 'Scores incoming citizen SOS signals (0–100) by people count, vulnerability, medical severity, and wait time.',
            },
            {
              title: '5. Route Safety',
              icon: Navigation,
              desc: 'Computes hazard-penalized A* routes and triggers instant mid-transit rerouting when hazards expand.',
            },
            {
              title: '6. Orchestrator',
              icon: ShieldCheck,
              desc: 'Resolves agent conflicts in the Swarm Debate feed and gates high-risk dispatches for Human-in-the-Loop approval.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-5 flex flex-col gap-3 hover:border-pink-500/40">
                <div className="w-10 h-10 rounded-xl bg-pink-500/15 text-pink-500 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-lg">{item.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.desc}
                </p>
              </Card>
            );
          })}
        </div>

        <div className="rounded-2xl glass-panel p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-pink-500/30">
          <div>
            <h3 className="font-display font-bold text-lg">Ready to stress-test the swarm?</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Scrub the Disaster Time-Machine, drop custom hazards in the What-If Simulator, or test offline Citizen SOS.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/simulator">
              <Button variant="outline">
                <Activity className="w-4 h-4" />
                What-If Simulator
              </Button>
            </Link>
            <Link href="/command-center">
              <Button variant="primary">Launch Operations Grid</Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
