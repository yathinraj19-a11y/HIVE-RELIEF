'use client';

import { useMemo } from 'react';
import { Activity, Download, FileText, ShieldCheck, Timer, TrendingUp, Users } from 'lucide-react';
import { AnalyticsCharts } from '@/components/analytics/AnalyticsCharts';
import { Badge, Button, Card } from '@/components/ui/primitives';
import {
  buildCategoryComparisonData,
  buildResilienceTimelineData,
  computeTimeSavedPct,
} from '@/lib/analyticsHelpers';
import { exportIncidentCsv, exportIncidentPdf } from '@/lib/exportReport';
import { useSwarmStore } from '@/store/useSwarmStore';

/**
 * Analytics & Resilience Score page comparing Swarm dispatch vs no-swarm baseline.
 */
export default function AnalyticsPage() {
  const scenarioName = useSwarmStore((s) => s.scenarioName);
  const tick = useSwarmStore((s) => s.tick);
  const metrics = useSwarmStore((s) => s.metrics);
  const orders = useSwarmStore((s) => s.orders);
  const sosRequests = useSwarmStore((s) => s.sosRequests);
  const vehicles = useSwarmStore((s) => s.vehicles);
  const facilities = useSwarmStore((s) => s.facilities);

  const timeSavedPct = computeTimeSavedPct(metrics);
  const comparisonData = useMemo(
    () => buildCategoryComparisonData(metrics.avgResponseTimeMin),
    [metrics.avgResponseTimeMin]
  );
  const timelineData = useMemo(
    () => buildResilienceTimelineData(metrics.livesReached, metrics.resilienceScore),
    [metrics.livesReached, metrics.resilienceScore]
  );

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
            <Download className="w-4 h-4" aria-hidden="true" /> Export CSV
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => exportIncidentPdf(scenarioName, tick, metrics, orders, vehicles, facilities)}
          >
            <FileText className="w-4 h-4" aria-hidden="true" /> Export PDF Report
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="p-5 border-pink-500/40 bg-gradient-to-br from-pink-500/10 to-amber-500/10 sm:col-span-2 lg:col-span-1">
          <div className="text-xs font-bold uppercase tracking-wider text-pink-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" /> Resilience Score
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
            <Users className="w-4 h-4 text-pink-500" aria-hidden="true" /> Lives Reached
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
            <Timer className="w-4 h-4 text-amber-500" aria-hidden="true" /> Avg Response Time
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
            <Activity className="w-4 h-4 text-emerald-500" aria-hidden="true" /> Supply Coverage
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
            <TrendingUp className="w-4 h-4 text-cyan-500" aria-hidden="true" /> Routes Re-planned
          </div>
          <div className="font-display text-3xl font-bold mt-2">
            {metrics.routesReplanned}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Zero-collision hazard avoidance
          </div>
        </Card>
      </div>

      <AnalyticsCharts comparisonData={comparisonData} timelineData={timelineData} />
    </div>
  );
}
