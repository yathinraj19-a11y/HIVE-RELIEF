'use client';

import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';

/**
 * Global Next.js error boundary providing safe recovery for the operations grid.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <Card className="max-w-md w-full p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-bold">Swarm Telemetry Recovery</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {error.message || 'An unexpected rendering issue occurred.'}
        </p>
        <Button onClick={reset} variant="primary" className="w-full">
          <RotateCcw className="w-4 h-4" /> Reload Operations Grid
        </Button>
      </Card>
    </div>
  );
}

