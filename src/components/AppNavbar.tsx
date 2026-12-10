'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  Bot,
  Boxes,
  Command,
  FlaskConical,
  Hexagon,
  Map,
  Menu,
  Moon,
  Play,
  Sun,
  Truck,
  X,
} from 'lucide-react';
import type { NavLinkItem } from '@/components/MobileNavDrawer';
import { MobileNavDrawer } from '@/components/MobileNavDrawer';
import { NotificationPopover } from '@/components/NotificationPopover';
import { startScriptedDemo } from '@/lib/demoRunner';
import { parseUserRole } from '@/lib/parsers';
import { cn } from '@/lib/utils';
import { useSwarmStore } from '@/store/useSwarmStore';

const NAV_LINKS: NavLinkItem[] = [
  { href: '/command-center', label: 'Command', icon: Map },
  { href: '/sos', label: 'Citizen SOS', icon: AlertTriangle },
  { href: '/inventory', label: 'Inventory', icon: Boxes },
  { href: '/fleet', label: 'Fleet', icon: Truck },
  { href: '/analytics', label: 'Analytics', icon: Activity },
  { href: '/simulator', label: 'What-If', icon: FlaskConical },
  { href: '/agents', label: 'Agents', icon: Bot },
];

/**
 * Global sticky navigation bar with role switcher, theme toggle, command palette trigger,
 * notification center, and one-click scripted demo control.
 */
export function AppNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  const theme = useSwarmStore((s) => s.theme);
  const toggleTheme = useSwarmStore((s) => s.toggleTheme);
  const role = useSwarmStore((s) => s.role);
  const setRole = useSwarmStore((s) => s.setRole);
  const setCommandPaletteOpen = useSwarmStore((s) => s.setCommandPaletteOpen);
  const demoState = useSwarmStore((s) => s.demoState);

  const handleRunDemo = () => {
    if (pathname !== '/command-center') {
      router.push('/command-center');
    }
    startScriptedDemo();
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-[#07090f]/90 backdrop-blur-md">
      <div className="max-w-[1680px] mx-auto px-3 sm:px-5 h-16 flex items-center justify-between gap-2">
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 min-h-[44px] pr-2"
          aria-label="HIVE RELIEF Home"
        >
          <div className="w-9 h-9 rounded-xl hive-gradient-bg flex items-center justify-center shadow-md shadow-pink-500/25">
            <Hexagon className="w-5 h-5 text-white fill-white/20" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <span className="font-display font-bold text-base tracking-tight block">
              HIVE <span className="hive-gradient-text">RELIEF</span>
            </span>
            <span className="text-[10px] uppercase tracking-widest text-slate-500 dark:text-slate-400 hidden sm:block">
              Swarm Logistics Grid
            </span>
          </div>
        </Link>

        <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-1">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap',
                  active
                    ? 'bg-pink-500/15 text-pink-600 dark:text-pink-300 border border-pink-500/30'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                )}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRunDemo}
            disabled={demoState.active}
            className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg hive-gradient-bg text-white text-xs font-semibold shadow-sm shadow-pink-500/20 hover:opacity-95 cursor-pointer disabled:opacity-70"
            title="Run 6-step autonomous disaster demonstration"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            {demoState.active ? `Demo ${demoState.step}/6` : 'Run Demo'}
          </button>

          <select
            id="role-switcher"
            value={role}
            onChange={(e) => {
              const nextRole = parseUserRole(e.target.value);
              setRole(nextRole);
              if (nextRole === 'citizen') router.push('/sos');
              if (nextRole === 'driver') router.push('/fleet');
              if (nextRole === 'commander') router.push('/command-center');
            }}
            className="hidden md:block min-h-[38px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 text-xs font-semibold"
            aria-label="Switch demo role"
          >
            <option value="commander">Role: Commander</option>
            <option value="driver">Role: Field Driver</option>
            <option value="citizen">Role: Citizen</option>
          </select>

          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 text-xs font-medium cursor-pointer"
            aria-label="Open command palette (Ctrl+K)"
            title="Command Palette (Ctrl+K)"
          >
            <Command className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden xl:inline text-slate-500 dark:text-slate-400">Ctrl+K</span>
          </button>

          <NotificationPopover />

          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {demoState.active && (
        <div
          role="status"
          aria-live="polite"
          className="bg-gradient-to-r from-pink-600/20 via-amber-500/20 to-pink-600/20 border-t border-pink-500/30 px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-3"
        >
          <span className="w-2 h-2 rounded-full bg-pink-500 animate-ping" aria-hidden="true" />
          <span>AUTO-DEMO: {demoState.label}</span>
        </div>
      )}

      {mobileOpen && (
        <MobileNavDrawer
          links={NAV_LINKS}
          pathname={pathname}
          role={role}
          onRoleChange={setRole}
          onRunDemo={handleRunDemo}
          onClose={() => setMobileOpen(false)}
        />
      )}
    </header>
  );
}
