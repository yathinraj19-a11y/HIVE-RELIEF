'use client';

import React from 'react';
import Link from 'next/link';
import { Play } from 'lucide-react';
import { parseUserRole } from '@/lib/parsers';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/swarm';

export interface NavLinkItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface MobileNavDrawerProps {
  links: NavLinkItem[];
  pathname: string;
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  onRunDemo: () => void;
  onClose: () => void;
}

/**
 * Responsive mobile navigation drawer with touch-friendly >=44px targets.
 */
export function MobileNavDrawer({
  links,
  pathname,
  role,
  onRoleChange,
  onRunDemo,
  onClose,
}: MobileNavDrawerProps) {
  return (
    <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b101b] px-4 py-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {links.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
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
          onClick={onRunDemo}
          className="flex-1 min-h-[44px] rounded-xl hive-gradient-bg text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" aria-hidden="true" />
          Run 2-Min Scripted Demo
        </button>
        <select
          value={role}
          onChange={(e) => onRoleChange(parseUserRole(e.target.value))}
          aria-label="Switch mobile role"
          className="min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-xs font-semibold"
        >
          <option value="commander">Commander</option>
          <option value="driver">Driver</option>
          <option value="citizen">Citizen</option>
        </select>
      </div>
    </div>
  );
}

