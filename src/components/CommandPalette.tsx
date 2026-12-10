'use client';

import { Search, X } from 'lucide-react';
import { useCommandPaletteActions } from '@/hooks/useCommandPaletteActions';

/**
 * Keyboard-accessible Command Palette (`Ctrl/Cmd+K`) for rapid navigation and Swarm actions.
 */
export function CommandPalette() {
  const { open, setOpen, query, setQuery, actions } = useCommandPaletteActions();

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
          <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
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
            <X className="w-4 h-4" aria-hidden="true" />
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
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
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
