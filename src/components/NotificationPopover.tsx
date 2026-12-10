'use client';

import React, { useState } from 'react';
import { Bell, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSwarmStore } from '@/store/useSwarmStore';

/**
 * Notification bell button and popover list showing recent Swarm alerts.
 */
export function NotificationPopover() {
  const [open, setOpen] = useState(false);
  const notifications = useSwarmStore((s) => s.notifications);
  const markAllNotificationsRead = useSwarmStore((s) => s.markAllNotificationsRead);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen(!open);
          if (!open) markAllNotificationsRead();
        }}
        className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center relative cursor-pointer"
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notification Center"
          className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl glass-panel shadow-2xl border border-slate-200 dark:border-slate-700 p-3 z-50"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Notification Center
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close notifications"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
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
  );
}

