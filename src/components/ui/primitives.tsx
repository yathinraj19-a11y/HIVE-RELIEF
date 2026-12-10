import * as React from 'react';
import { cn } from '@/lib/utils';

/** Glassmorphic container card surface. */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-xl glass-panel shadow-sm transition-colors',
        className
      )}
      {...props}
    />
  );
}

/** Accessible high-contrast status badge. */
export function Badge({
  variant = 'default',
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  variant?: 'default' | 'critical' | 'warning' | 'success' | 'info' | 'outline';
}) {
  // Color-blind-safe high-contrast palettes (distinct luminance + icons/text)
  const styles: Record<string, string> = {
    default: 'bg-slate-500/15 text-slate-700 dark:text-slate-200 border-slate-500/30',
    critical: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40',
    warning: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40',
    success: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/40',
    info: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/40',
    outline: 'bg-transparent text-slate-700 dark:text-slate-300 border-slate-400/40',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight',
        styles[variant],
        className
      )}
      {...props}
    />
  );
}

/** Touch-friendly interactive action button with emergency theme variants. */
export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const variants: Record<string, string> = {
    primary:
      'hive-gradient-bg text-white shadow-md shadow-pink-500/20 hover:opacity-95 active:scale-[0.98]',
    secondary:
      'bg-slate-200 text-slate-900 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
    outline:
      'border border-slate-300 dark:border-slate-700 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70',
    ghost:
      'bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 shadow-sm shadow-rose-500/20',
  };
  const sizes: Record<string, string> = {
    sm: 'min-h-[36px] px-3 py-1.5 text-xs rounded-lg',
    md: 'min-h-[44px] px-4 py-2 text-sm rounded-xl',
    lg: 'min-h-[48px] px-6 py-3 text-base rounded-xl',
  };
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-all cursor-pointer disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

