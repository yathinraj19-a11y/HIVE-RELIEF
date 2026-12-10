'use client';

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
import { Card } from '@/components/ui/primitives';
import type { CategoryComparisonPoint, TimelineTrajectoryPoint } from '@/lib/analyticsHelpers';
import { RECHARTS_TOOLTIP_STYLE } from '@/lib/constants';

interface AnalyticsChartsProps {
  comparisonData: CategoryComparisonPoint[];
  timelineData: TimelineTrajectoryPoint[];
}

/**
 * Recharts comparison and resilience trajectory charts for the Analytics page.
 */
export function AnalyticsCharts({ comparisonData, timelineData }: AnalyticsChartsProps) {
  return (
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
              <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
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
              <Tooltip contentStyle={RECHARTS_TOOLTIP_STYLE} />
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
  );
}

