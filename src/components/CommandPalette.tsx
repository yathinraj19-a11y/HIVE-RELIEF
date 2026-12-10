'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  Bot,
  Boxes,
  FlaskConical,
  Map,
  Play,
  Search,
  Sparkles,
  SunMoon,
  Truck,
  X,
  Zap,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import { startScriptedDemo } from '@/lib/demoRunner';
import { useSwarmStore } from '@/store/useSwarmStore';

/**
 * Keyboard-accessible Command Palette (`Ctrl/Cmd+K`) for rapid navigation and Swarm actions.
 */
export function CommandPalette() {
  const router = useRouter();
  const open = useSwarmStore((s) => s.commandPaletteOpen);
  const setOpen = useSwarmStore((s) => s.setCommandPaletteOpen);
  const loadScenario = useSwarmStore((s) => s.loadScenario);
  const triggerDisasterSpike = useSwarmStore((s) => s.triggerDisasterSpike);
  const toggleTheme = useSwarmStore((s) => s.toggleTheme);
  const sosRequests = useSwarmStore((s) => s.sosRequests);
  const dispatchNearestToSos = useSwarmStore((s) => s.dispatchNearestToSos);

  const [query, setQuery] = useState('');

  const topSos = useMemo(
    () =>
      sosRequests
        .filter((s) => s.status === 'pending' || s.status === 'triaged')
        .sort((a, b) => b.urgencyScore - a.urgencyScore)[0],
    [sosRequests]
  );

  const actions = useMemo(() => {
    const base = [
      { id: 'nav-cmd', label: 'Open Command Center', group: 'Navigate', icon: Map, run: () => router.push('/command-center') },
      { id: 'nav-sos', label: 'Open Citizen SOS Portal', group: 'Navigate', icon: AlertTriangle, run: () => router.push('/sos') },
      { id: 'nav-inv', label: 'Open Supply & Inventory', group: 'Navigate', icon: Boxes, run: () => router.push('/inventory') },
      { id: 'nav-flt', label: 'Open Fleet Telemetry', group: 'Navigate', icon: Truck, run: () => router.push('/fleet') },
      { id: 'nav-ana', label: 'Open Analytics & Resilience Score', group: 'Navigate', icon: Activity, run: () => router.push('/analytics') },
      { id: 'nav-sim', label: 'Open What-If Simulator', group: 'Navigate', icon: FlaskConical, run: () => router.push('/simulator') },
      { id: 'nav-agt', label: 'Open Swarm Agents Architecture', group: 'Navigate', icon: Bot, run: () => router.push('/agents') },
      { id: 'act-demo', label: 'Run Scripted Disaster Demo', group: 'Swarm Actions', icon: Play, run: () => { router.push('/command-center'); startScriptedDemo(); } },
      { id: 'act-spike', label: 'Trigger Disaster Escalation Spike', group: 'Swarm Actions', icon: Zap, run: () => triggerDisasterSpike() },
      { id: 'act-theme', label: 'Toggle Dark / Light Theme', group: 'Preferences', icon: SunMoon, run: () => toggleTheme() },
      ...SCENARIO_PRESETS.map((sc) => ({
        id: `sc-${sc.id}`,
        label: `Switch Scenario: ${sc.name}`,
        group: 'Scenarios',
        icon: Sparkles,
        run: () => loadScenario(sc.id),
      })),
    ];

    if (topSos) {
      base.unshift({
        id: 'act-dispatch-top',
        label: `Dispatch Nearest Vehicle to ${topSos.id} (Urgency ${topSos.urgencyScore})`,
        group: 'Swarm Actions',
        icon: Truck,
        run: () => dispatchNearestToSos(topSos.id),
      });
    }

    return base.filter((a) =>
      a.label.toLowerCase().includes(query.trim().toLowerCase())
    );
  }, [dispatchNearestToSos, loadScenario, query, router, toggleTheme, topSos, triggerDisasterSpike]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl glass-panel border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-4 h-4 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, page, or scenario..."
            className="flex-1 bg-transparent text-sm outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close command palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {actions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => {
                  act.run();
                  setOpen(false);
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left text-sm hover:bg-pink-500/15 hover:text-pink-500 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5 font-medium">
                  <Icon className="w-4 h-4 shrink-0" />
                  {act.label}
                </span>
                <span className="text-[11px] uppercase tracking-wider text-slate-400">
                  {act.group}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

