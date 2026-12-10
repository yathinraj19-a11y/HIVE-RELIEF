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
  Sparkles,
  SunMoon,
  Truck,
  Zap,
} from 'lucide-react';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import { startScriptedDemo } from '@/lib/demoRunner';
import { useSwarmStore } from '@/store/useSwarmStore';

interface PaletteAction {
  id: string;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
}

/**
 * Custom hook building filterable Command Palette actions and navigation shortcuts.
 */
export function useCommandPaletteActions() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  const open = useSwarmStore((s) => s.commandPaletteOpen);
  const setOpen = useSwarmStore((s) => s.setCommandPaletteOpen);
  const loadScenario = useSwarmStore((s) => s.loadScenario);
  const triggerDisasterSpike = useSwarmStore((s) => s.triggerDisasterSpike);
  const toggleTheme = useSwarmStore((s) => s.toggleTheme);
  const sosRequests = useSwarmStore((s) => s.sosRequests);
  const dispatchNearestToSos = useSwarmStore((s) => s.dispatchNearestToSos);

  const topSos = useMemo(
    () =>
      sosRequests
        .filter((s) => s.status === 'pending' || s.status === 'triaged')
        .sort((a, b) => b.urgencyScore - a.urgencyScore)[0],
    [sosRequests]
  );

  const actions = useMemo(() => {
    const base: PaletteAction[] = [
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

    const q = query.trim().toLowerCase();
    return base.filter((a) => a.label.toLowerCase().includes(q));
  }, [dispatchNearestToSos, loadScenario, query, router, toggleTheme, topSos, triggerDisasterSpike]);

  return { open, setOpen, query, setQuery, actions };
}

