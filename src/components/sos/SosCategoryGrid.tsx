'use client';

import { Droplets, HeartPulse, Home, LifeBuoy, Utensils } from 'lucide-react';
import { SOS_CATEGORIES } from '@/lib/parsers';
import type { SOSCategory } from '@/types/swarm';

const CATEGORY_ICONS: Record<SOSCategory, React.ComponentType<{ className?: string }>> = {
  water: Droplets,
  food: Utensils,
  medical: HeartPulse,
  rescue: LifeBuoy,
  shelter: Home,
};

interface SosCategoryGridProps {
  label: string;
  selected: SOSCategory;
  categoryLabels: Record<SOSCategory, string>;
  onSelect: (cat: SOSCategory) => void;
}

/**
 * Accessible toggle grid for selecting an emergency SOS category.
 */
export function SosCategoryGrid({
  label,
  selected,
  categoryLabels,
  onSelect,
}: SosCategoryGridProps) {
  return (
    <div>
      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
        {label}
      </span>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {SOS_CATEGORIES.map((cat) => {
          const Icon = CATEGORY_ICONS[cat];
          const active = selected === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(cat)}
              className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                active
                  ? 'hive-gradient-bg text-white border-transparent shadow-md shadow-pink-500/20'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{categoryLabels[cat]}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

