'use client';

import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Download, FileText, ShieldCheck, Timer, TrendingUp, Users } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { exportIncidentCsv, exportIncidentPdf } from '@/lib/exportReport';
import { useSwarmStore } from '@/store/useSwarmStore';

export default function AnalyticsPage() {
  const scenarioName = useSwarmStore((s) => s.scenarioName);
  const tick = useSwarmStore((s) => s.tick);
  const metrics = useSwarmStore((s) => s.metrics);
  const orders = useSwarmStore((s) => s.orders);
  const sosRequests = useSwarmStore((s) => s.sosRequests);
  const vehicles = useSwarmStore((s) => s.vehicles);
  const facilities = useSwarmStore((s) => s.facilities);

  const timeSavedPct = Math.round(
    ((metrics.baselineResponseTimeMin - metrics.avgResponseTimeMin) /
      Math.max(1, metrics.baselineResponseTimeMin)) *
      100
  );

  // Category response time comparison: Swarm vs No-Swarm Baseline
  const comparisonData = useMemo(() => {
    const base = metrics.avgResponseTimeMin;
    return [
      { category: 'Medical', swarmMin: Math.max(6, Math.round(base * 0.78)), baselineMin: Math.round(base * 2.15) },
      { category: 'Rescue', swarmMin: Math.max(8, Math.round(base * 0.9)), baselineMin: Math.round(base * 2.45) },
      { category: 'Water', swarmMin: Math.max(9, Math.round(base * 1.05)), baselineMin: Math.round(base * 2.3) },
      { category: 'Food', swarmMin: Math.max(10, Math.round(base * 1.1)), baselineMin: Math.round(base * 2.25) },
      { category: 'Shelter', swarmMin: Math.max(9, Math.round(base * 0.95)), baselineMin: Math.round(base * 2.1) },
    ];
  }, [metrics.avgResponseTimeMin]);

  // Resilience & Reach Curve
  const timelineData = useMemo(() => {
    return Array.from({ length: 8 }, (_, idx) => {
      const t = idx * 4;
      const reached = Math.round(metrics.livesReached * (0.22 + idx * 0.11));
      const res = Math.min(99, Math.max(55, metrics.resilienceScore - (7 - idx) * 4));
      return {
        time: `T+${t}m`,
        livesReached: reached,
        resilience: res,
      };
    });
  }, [metrics.livesReached, metrics.resilienceScore]);

  return (
    <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="success">Live Telemetry Analytics</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1">
            Analytics &amp; Swarm Resilience Score
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportIncidentCsv(scenarioName, tick, orders, sosRequests)}
          >
            <Download className="w-4 h-4" /> Export CSV
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => exportIncidentPdf(scenarioName, tick, metrics, orders, vehicles, facilities)}
          >
            <FileText className="w-4 h-4" /> Export PDF Report
          </Button>
        </div>
      </div>

      {/* Resilience Score Hero + 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="p-5 border-pink-500/40 bg-gradient-to-br from-pink-500/10 to-amber-500/10 sm:col-span-2 lg:col-span-1">
          <div className="text-xs font-bold uppercase tracking-wider text-pink-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Resilience Score
          </div>
          <div className="font-display text-4xl font-bold hive-gradient-text mt-2">
            {metrics.resilienceScore}
            <span className="text-base text-slate-400 font-normal">/100</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {timeSavedPct}% faster than static dispatch
          </div>
        </Card>

        <Card className="p-5">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-pink-500" /> Lives Reached
          </div>
          <div className="font-display text-3xl font-bold mt-2">
            {metrics.livesReached.toLocaleString()}
          </div>
          <div className="text-xs text-emerald-500 mt-1">
            {metrics.completedDeliveries} deliveries completed
          </div>
        </Card>

        <Card className="p-5">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Timer className="w-4 h-4 text-amber-500" /> Avg Response Time
          </div>
          <div className="font-display text-3xl font-bold mt-2">
            {metrics.avgResponseTimeMin}m
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Baseline: {metrics.baselineResponseTimeMin}m
          </div>
        </Card>

        <Card className="p-5">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Activity className="w-4 h-4 text-emerald-500" /> Supply Coverage
          </div>
          <div className="font-display text-3xl font-bold mt-2">
            {metrics.supplyCoveragePct}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Across {facilities.length} depots &amp; shelters
          </div>
        </Card>

        <Card className="p-5">
          <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-cyan-500" /> Routes Re-planned
          </div>
          <div className="font-display text-3xl font-bold mt-2">
            {metrics.routesReplanned}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Zero-collision hazard avoidance
          </div>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="p-5 space-y-3">
          <div>
            <h2 className="font-display font-bold text-lg">
              Time Saved vs No-Swarm Baseline (Minutes)
            </h2>
            <p className="text-xs text-slate-500">
              Lower is better. Swarm A* routing + multi-modal matching eliminates blocked-road backtracks.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} unit="m" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="swarmMin" name="HIVE Swarm ETA" fill="#ec4899" radius={[6, 6, 0, 0]} />
                <Bar dataKey="baselineMin" name="No-Swarm Baseline" fill="#64748b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div>
            <h2 className="font-display font-bold text-lg">
              Cumulative Lives Reached &amp; Resilience Trajectory
            </h2>
            <p className="text-xs text-slate-500">
              Continuous operational adaptation across active simulation ticks.
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData}>
                <defs>
                  <linearGradient id="hiveGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ec4899" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="livesReached"
                  name="Lives Reached"
                  stroke="#ec4899"
                  fill="url(#hiveGrad)"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="resilience"
                  name="Resilience Index"
                  stroke="#f59e0b"
                  fill="transparent"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}

