'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  Bell,
  Boxes,
  Bot,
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
import { startScriptedDemo } from '@/lib/demoRunner';
import { cn } from '@/lib/utils';
import { useSwarmStore } from '@/store/useSwarmStore';
import { UserRole } from '@/types/swarm';

const NAV_LINKS = [
  { href: '/command-center', label: 'Command', icon: Map },
  { href: '/sos', label: 'Citizen SOS', icon: AlertTriangle },
  { href: '/inventory', label: 'Inventory', icon: Boxes },
  { href: '/fleet', label: 'Fleet', icon: Truck },
  { href: '/analytics', label: 'Analytics', icon: Activity },
  { href: '/simulator', label: 'What-If', icon: FlaskConical },
  { href: '/agents', label: 'Agents', icon: Bot },
];

export function AppNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const theme = useSwarmStore((s) => s.theme);
  const toggleTheme = useSwarmStore((s) => s.toggleTheme);
  const role = useSwarmStore((s) => s.role);
  const setRole = useSwarmStore((s) => s.setRole);
  const notifications = useSwarmStore((s) => s.notifications);
  const markAllNotificationsRead = useSwarmStore((s) => s.markAllNotificationsRead);
  const setCommandPaletteOpen = useSwarmStore((s) => s.setCommandPaletteOpen);
  const demoState = useSwarmStore((s) => s.demoState);

  const unreadCount = notifications.filter((n) => !n.read).length;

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
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 shrink-0 min-h-[44px] pr-2"
          aria-label="HIVE RELIEF Home"
        >
          <div className="w-9 h-9 rounded-xl hive-gradient-bg flex items-center justify-center shadow-md shadow-pink-500/25">
            <Hexagon className="w-5 h-5 text-white fill-white/20" />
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

        {/* Desktop Nav */}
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
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Utility Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* One-Click Demo Button */}
          <button
            type="button"
            onClick={handleRunDemo}
            disabled={demoState.active}
            className="hidden sm:inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg hive-gradient-bg text-white text-xs font-semibold shadow-sm shadow-pink-500/20 hover:opacity-95 cursor-pointer disabled:opacity-70"
            title="Run 6-step autonomous disaster demonstration"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            {demoState.active ? `Demo ${demoState.step}/6` : 'Run Demo'}
          </button>

          {/* Role Switcher */}
          <label className="sr-only" htmlFor="role-switcher">
            Active User Role
          </label>
          <select
            id="role-switcher"
            value={role}
            onChange={(e) => {
              const nextRole = e.target.value as UserRole;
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

          {/* Command Palette */}
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="min-h-[40px] min-w-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 text-xs font-medium cursor-pointer"
            aria-label="Open command palette (Ctrl+K)"
            title="Command Palette (Ctrl+K)"
          >
            <Command className="w-3.5 h-3.5" />
            <span className="hidden xl:inline text-slate-500 dark:text-slate-400">Ctrl+K</span>
          </button>

          {/* Notifications */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen(!notifOpen);
                if (!notifOpen) markAllNotificationsRead();
              }}
              className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center relative cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl glass-panel shadow-2xl border border-slate-200 dark:border-slate-700 p-3 z-50">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Notification Center
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    aria-label="Close notifications"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">No recent alerts.</p>
                  ) : (
                    notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        className="rounded-lg p-2.5 bg-slate-100/80 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/70 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 font-semibold">
                          <span
                            className={cn(
                              n.severity === 'critical' && 'text-rose-500',
                              n.severity === 'warning' && 'text-amber-500',
                              n.severity === 'success' && 'text-emerald-500'
                            )}
                          >
                            {n.title}
                          </span>
                          <span className="text-[10px] text-slate-400">{n.timestamp}</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 mt-0.5 leading-snug">
                          {n.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden min-h-[44px] min-w-[44px] rounded-lg border border-slate-300 dark:border-slate-700 flex items-center justify-center cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Live Demo Progress Banner */}
      {demoState.active && (
        <div className="bg-gradient-to-r from-pink-600/20 via-amber-500/20 to-pink-600/20 border-t border-pink-500/30 px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-3">
          <span className="w-2 h-2 rounded-full bg-pink-500 animate-ping" />
          <span>AUTO-DEMO: {demoState.label}</span>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101b] px-4 py-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    'min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-2 border',
                    active
                      ? 'bg-pink-500/15 text-pink-500 border-pink-500/40'
                      : 'border-slate-200 dark:border-slate-800'
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleRunDemo}
              className="flex-1 min-h-[44px] rounded-xl hive-gradient-bg text-white text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Play className="w-4 h-4 fill-current" />
              Run 2-Min Scripted Demo
            </button>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              aria-label="Switch mobile role"
              className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-xs font-semibold"
            >
              <option value="commander">Commander</option>
              <option value="driver">Driver</option>
              <option value="citizen">Citizen</option>
            </select>
          </div>
        </div>
      )}
    </header>
  );
}

