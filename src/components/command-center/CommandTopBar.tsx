'use client';

import React from 'react';
import { CloudRain, Download, FileText, Mic, MicOff, Play, Share2, Zap } from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import { AutonomyLevel, WeatherState } from '@/types/swarm';

interface CommandTopBarProps {
  scenarioId: string;
  autonomyLevel: AutonomyLevel;
  weather: WeatherState;
  useLiveWeather: boolean;
  voiceListening: boolean;
  copiedShare: boolean;
  onScenarioChange: (id: string) => void;
  onTriggerDisaster: () => void;
  onAutonomyChange: (level: AutonomyLevel) => void;
  onToggleWeather: () => void;
  onVoiceCommand: () => void;
  onShare: () => void;
  onExportCsv: () => void;
  onExportPdf: () => void;
  onRunDemo: () => void;
}

/**
 * Top operational control bar for the Command Center: scenario switching,
 * disaster injection, autonomy gating, weather telemetry, voice commands, and exports.
 */
export function CommandTopBar(props: CommandTopBarProps) {
  return (
    <Card className="p-3 flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={props.scenarioId}
          onChange={(e) => props.onScenarioChange(e.target.value)}
          aria-label="Select disaster scenario"
          className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold"
        >
          {SCENARIO_PRESETS.map((sc) => (
            <option key={sc.id} value={sc.id}>
              {sc.name}
            </option>
          ))}
        </select>

        <Button size="sm" variant="danger" onClick={props.onTriggerDisaster}>
          <Zap className="w-3.5 h-3.5" aria-hidden="true" />
          Trigger Disaster
        </Button>

        <div
          className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-900"
          role="group"
          aria-label="Swarm Autonomy Level"
        >
          {(['manual', 'assisted', 'autonomous'] as AutonomyLevel[]).map((lvl) => (
            <button
              key={lvl}
              type="button"
              aria-pressed={props.autonomyLevel === lvl}
              onClick={() => props.onAutonomyChange(lvl)}
              className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold capitalize cursor-pointer transition-colors ${
                props.autonomyLevel === lvl
                  ? 'hive-gradient-bg text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={props.onToggleWeather}
          aria-label="Toggle between Open-Meteo live weather and simulated disaster weather"
          className="min-h-[38px] px-3 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-xs font-semibold flex items-center gap-1.5 text-cyan-700 dark:text-cyan-300 cursor-pointer"
        >
          <CloudRain className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {props.weather.temperatureC.toFixed(1)}°C • {Math.round(props.weather.windSpeedKmh)}{' '}
            km/h • {props.useLiveWeather ? 'Open-Meteo Live' : 'Sim Override'}
          </span>
        </button>

        <Button
          size="sm"
          variant={props.voiceListening ? 'danger' : 'outline'}
          onClick={props.onVoiceCommand}
          aria-label="Activate voice command"
        >
          {props.voiceListening ? (
            <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">
            {props.voiceListening ? 'Listening...' : 'Voice Cmd'}
          </span>
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={props.onShare}
          aria-label="Copy shareable scenario link"
        >
          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{props.copiedShare ? 'Link Copied' : 'Share'}</span>
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={props.onExportCsv}
          aria-label="Export incident report as CSV"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden md:inline">CSV</span>
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={props.onExportPdf}
          aria-label="Export incident report as PDF"
        >
          <FileText className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden md:inline">PDF</span>
        </Button>

        <Button size="sm" variant="primary" onClick={props.onRunDemo}>
          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          <span className="hidden sm:inline">Run Demo</span>
        </Button>
      </div>
    </Card>
  );
}

