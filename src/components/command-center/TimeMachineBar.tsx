'use client';

import React from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';

interface TimeMachineBarProps {
  tick: number;
  maxRecordedTick: number;
  isPlaying: boolean;
  speed: 1 | 5 | 20;
  onTogglePlay: () => void;
  onSpeedChange: (speed: 1 | 5 | 20) => void;
  onReset: () => void;
  onScrub: (targetTick: number) => void;
}

/**
 * Bottom Disaster Time-Machine bar for playing, speeding up, resetting,
 * and scrubbing through simulation snapshots.
 */
export function TimeMachineBar({
  tick,
  maxRecordedTick,
  isPlaying,
  speed,
  onTogglePlay,
  onSpeedChange,
  onReset,
  onScrub,
}: TimeMachineBarProps) {
  return (
    <Card className="p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant={isPlaying ? 'secondary' : 'primary'}
          onClick={onTogglePlay}
          aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" aria-hidden="true" />
          ) : (
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
          )}
          {isPlaying ? 'Pause' : 'Play'}
        </Button>

        <div
          className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5"
          role="group"
          aria-label="Simulation speed"
        >
          {([1, 5, 20] as const).map((sp) => (
            <button
              key={sp}
              type="button"
              aria-pressed={speed === sp}
              onClick={() => onSpeedChange(sp)}
              className={`min-h-[34px] px-2.5 rounded-md text-xs font-bold cursor-pointer ${
                speed === sp
                  ? 'bg-pink-500/20 text-pink-700 dark:text-pink-200'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {sp}x
            </button>
          ))}
        </div>

        <Button
          size="sm"
          variant="ghost"
          onClick={onReset}
          aria-label="Reset simulation timeline"
          title="Reset timeline to T+2m"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="flex-1 flex items-center gap-3">
        <label htmlFor="time-machine-slider" className="text-xs font-bold whitespace-nowrap hive-gradient-text">
          Disaster Time-Machine
        </label>
        <input
          id="time-machine-slider"
          type="range"
          min={1}
          max={Math.max(20, maxRecordedTick + 6)}
          value={tick}
          onChange={(e) => onScrub(Number(e.target.value))}
          aria-label="Disaster Time-Machine timeline scrubber"
          className="flex-1 accent-pink-500 cursor-pointer"
        />
        <span className="font-mono-code text-xs font-bold whitespace-nowrap">
          T+{tick * 2} min (Tick {tick})
        </span>
      </div>
    </Card>
  );
}

