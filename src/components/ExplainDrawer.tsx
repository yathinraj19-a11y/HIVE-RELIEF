'use client';

import { CheckCircle2, Cpu, ShieldAlert, Sparkles, X } from 'lucide-react';
import { Badge, Button } from '@/components/ui/primitives';
import { useSwarmStore } from '@/store/useSwarmStore';

/**
 * Slide-over Explainability Drawer detailing inputs, alternatives, and chosen Swarm rationale.
 */
export function ExplainDrawer() {
  const explanation = useSwarmStore((s) => s.activeExplanation);
  const closeExplanation = useSwarmStore((s) => s.closeExplanation);

  if (!explanation) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Agent Decision Explanation"
      onClick={closeExplanation}
    >
      <aside
        className="w-full max-w-md h-full bg-white dark:bg-[#0b101b] border-l border-slate-200 dark:border-slate-800 p-5 overflow-y-auto shadow-2xl flex flex-col gap-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="info">
                <Sparkles className="w-3 h-3" />
                Explainable Swarm Decision
              </Badge>
              <Badge variant="outline">
                <Cpu className="w-3 h-3" />
                {explanation.modelUsed}
              </Badge>
            </div>
            <h2 className="font-display text-lg font-bold">{explanation.title}</h2>
          </div>
          <button
            type="button"
            onClick={closeExplanation}
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
            aria-label="Close explanation drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {explanation.summary}
        </p>

        {/* Inputs */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 bg-slate-50 dark:bg-slate-900/50">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
            Observed Telemetry Inputs
          </h3>
          <dl className="grid grid-cols-2 gap-2.5 text-xs">
            {Object.entries(explanation.inputs).map(([key, val]) => (
              <div key={key}>
                <dt className="text-slate-500 dark:text-slate-400">{key}</dt>
                <dd className="font-semibold font-mono-code mt-0.5">{val}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Alternatives Considered */}
        {explanation.alternatives.length > 0 && (
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              Alternatives Evaluated & Utility Scores
            </h3>
            <div className="space-y-2">
              {explanation.alternatives.map((alt, idx) => {
                const chosen = idx === 0;
                return (
                  <div
                    key={alt.option}
                    className={`rounded-xl border p-3 text-xs ${
                      chosen
                        ? 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span className="flex items-center gap-1.5">
                        {chosen ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        {alt.option}
                      </span>
                      <span className="font-mono-code">Score {alt.score}</span>
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-slate-500 dark:text-slate-400">
                      <span>ETA: {alt.etaMin} min</span>
                      <span>Risk: {alt.risk.toFixed(2)}</span>
                    </div>
                    {alt.rejectedReason && (
                      <p className="mt-1 text-[11px] text-amber-600 dark:text-amber-400">
                        Rejected: {alt.rejectedReason}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Chosen Rationale */}
        <div className="rounded-xl border border-pink-500/30 bg-pink-500/10 p-3.5">
          <div className="flex items-center justify-between text-xs font-bold mb-1">
            <span className="text-pink-600 dark:text-pink-300">Reason Chosen</span>
            <span className="font-mono-code">Confidence {Math.round(explanation.confidence * 100)}%</span>
          </div>
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            {explanation.rationale}
          </p>
        </div>

        <Button variant="secondary" onClick={closeExplanation} className="mt-auto">
          Close Inspector
        </Button>
      </aside>
    </div>
  );
}

