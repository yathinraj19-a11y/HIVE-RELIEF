/**
 * Skeleton loading placeholder rendered during route transitions.
 */
export default function Loading() {
  return (
    <div className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-4 animate-pulse">
      <div className="h-10 w-64 rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="h-48 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-48 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-48 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="h-72 rounded-xl bg-slate-200 dark:bg-slate-800" />
    </div>
  );
}

