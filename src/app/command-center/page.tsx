'use client';

import React, { useMemo, useState } from 'react';
import { Layers, Table2, Map as MapIcon } from 'lucide-react';
import { SwarmMap } from '@/components/SwarmMap';
import { AgentStatusList } from '@/components/command-center/AgentStatusList';
import { CommandTopBar } from '@/components/command-center/CommandTopBar';
import { MapAccessibleTable } from '@/components/command-center/MapAccessibleTable';
import { OrdersAndSosPanel } from '@/components/command-center/OrdersAndSosPanel';
import { SwarmDebateFeed } from '@/components/command-center/SwarmDebateFeed';
import { TimeMachineBar } from '@/components/command-center/TimeMachineBar';
import { Badge, Card } from '@/components/ui/primitives';
import { startScriptedDemo } from '@/lib/demoRunner';
import { exportIncidentCsv, exportIncidentPdf } from '@/lib/exportReport';
import { startVoiceRecognition } from '@/lib/speech';
import { useSwarmStore } from '@/store/useSwarmStore';
import { MapLayerVisibility } from '@/types/swarm';

type MobileTab = 'map' | 'agents' | 'orders' | 'fleet';

const LAYER_LABELS: Array<{ key: keyof MapLayerVisibility; label: string }> = [
  { key: 'hazards', label: 'Hazards' },
  { key: 'vehicles', label: 'Fleet' },
  { key: 'depots', label: 'Depots' },
  { key: 'shelters', label: 'Shelters' },
  { key: 'sos', label: 'SOS Pins' },
  { key: 'routes', label: 'Routes' },
  { key: 'blockedRoads', label: 'Blocked' },
];

export default function CommandCenterPage() {
  const [mobileTab, setMobileTab] = useState<MobileTab>('map');
  const [showMapTable, setShowMapTable] = useState(false);
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const scenarioId = useSwarmStore((s) => s.scenarioId);
  const scenarioName = useSwarmStore((s) => s.scenarioName);
  const tick = useSwarmStore((s) => s.tick);
  const maxRecordedTick = useSwarmStore((s) => s.maxRecordedTick);
  const isPlaying = useSwarmStore((s) => s.isPlaying);
  const speed = useSwarmStore((s) => s.speed);
  const autonomyLevel = useSwarmStore((s) => s.autonomyLevel);
  const weather = useSwarmStore((s) => s.weather);
  const useLiveWeather = useSwarmStore((s) => s.useLiveWeather);
  const hazards = useSwarmStore((s) => s.hazards);
  const agents = useSwarmStore((s) => s.agents);
  const debateMessages = useSwarmStore((s) => s.debateMessages);
  const orders = useSwarmStore((s) => s.orders);
  const vehicles = useSwarmStore((s) => s.vehicles);
  const facilities = useSwarmStore((s) => s.facilities);
  const sosRequests = useSwarmStore((s) => s.sosRequests);
  const restockOrders = useSwarmStore((s) => s.restockOrders);
  const metrics = useSwarmStore((s) => s.metrics);
  const layers = useSwarmStore((s) => s.layers);

  const loadScenario = useSwarmStore((s) => s.loadScenario);
  const togglePlay = useSwarmStore((s) => s.togglePlay);
  const setSpeed = useSwarmStore((s) => s.setSpeed);
  const scrubToTick = useSwarmStore((s) => s.scrubToTick);
  const setAutonomyLevel = useSwarmStore((s) => s.setAutonomyLevel);
  const triggerDisasterSpike = useSwarmStore((s) => s.triggerDisasterSpike);
  const toggleWeatherSource = useSwarmStore((s) => s.toggleWeatherSource);
  const toggleLayer = useSwarmStore((s) => s.toggleLayer);
  const setLayerVisibility = useSwarmStore((s) => s.setLayerVisibility);
  const openExplanation = useSwarmStore((s) => s.openExplanation);
  const approveOrder = useSwarmStore((s) => s.approveOrder);
  const rejectOrder = useSwarmStore((s) => s.rejectOrder);
  const dispatchNearestToSos = useSwarmStore((s) => s.dispatchNearestToSos);

  const topPendingSos = useMemo(
    () =>
      sosRequests
        .filter((s) => s.createdTick <= tick && (s.status === 'pending' || s.status === 'triaged'))
        .sort((a, b) => b.urgencyScore - a.urgencyScore)
        .slice(0, 6),
    [sosRequests, tick]
  );

  const handleVoiceCommand = () => {
    startVoiceRecognition({
      lang: 'en-US',
      onListeningChange: (listening) => {
        setVoiceListening(listening);
        if (!listening) setTimeout(() => setVoiceFeedback(null), 4000);
      },
      onTranscript: (transcript) => {
        const cmd = transcript.toLowerCase();
        setVoiceFeedback(`Heard: "${cmd}"`);
        if (cmd.includes('flood') || cmd.includes('hazard')) {
          setLayerVisibility('hazards', true);
          setLayerVisibility('blockedRoads', true);
        } else if (cmd.includes('dispatch') || cmd.includes('nearest')) {
          if (topPendingSos[0]) dispatchNearestToSos(topPendingSos[0].id);
        } else if (cmd.includes('trigger')) {
          triggerDisasterSpike();
        } else if (cmd.includes('play') || cmd.includes('start')) {
          if (!isPlaying) togglePlay();
        } else if (cmd.includes('pause') || cmd.includes('stop')) {
          if (isPlaying) togglePlay();
        }
      },
      onUnsupported: () => {
        setLayerVisibility('hazards', true);
        if (topPendingSos[0]) {
          const unit = dispatchNearestToSos(topPendingSos[0].id);
          setVoiceFeedback(unit ? `Voice Sim: Dispatched ${unit} to ${topPendingSos[0].id}` : 'Voice Sim: Highlighted flood hazard zones');
        } else {
          setVoiceFeedback('Voice Sim: Highlighted flooded zones');
        }
        setTimeout(() => setVoiceFeedback(null), 4000);
      },
    });
  };

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}/command-center?scenario=${scenarioId}&autonomy=${autonomyLevel}&tick=${tick}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <div className="flex-1 flex flex-col max-w-[1680px] w-full mx-auto px-3 sm:px-5 py-3 gap-3">
      <h1 className="sr-only">HIVE RELIEF Command Center</h1>

      <CommandTopBar
        scenarioId={scenarioId}
        autonomyLevel={autonomyLevel}
        weather={weather}
        useLiveWeather={useLiveWeather}
        voiceListening={voiceListening}
        copiedShare={copiedShare}
        onScenarioChange={loadScenario}
        onTriggerDisaster={triggerDisasterSpike}
        onAutonomyChange={setAutonomyLevel}
        onToggleWeather={() => toggleWeatherSource(!useLiveWeather)}
        onVoiceCommand={handleVoiceCommand}
        onShare={handleCopyShareLink}
        onExportCsv={() => exportIncidentCsv(scenarioName, tick, orders, sosRequests)}
        onExportPdf={() => exportIncidentPdf(scenarioName, tick, metrics, orders, vehicles, facilities)}
        onRunDemo={() => startScriptedDemo()}
      />

      {voiceFeedback && (
        <div role="status" className="rounded-lg bg-pink-500/15 border border-pink-500/40 px-3 py-1.5 text-xs font-semibold text-pink-500">
          {voiceFeedback}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 flex items-center gap-1 mr-1">
            <Layers className="w-3.5 h-3.5" aria-hidden="true" /> Layers:
          </span>
          {LAYER_LABELS.map((l) => (
            <button
              key={l.key}
              type="button"
              aria-pressed={layers[l.key]}
              onClick={() => toggleLayer(l.key)}
              className={`min-h-[34px] px-2.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                layers[l.key]
                  ? 'bg-pink-500/15 border-pink-500/40 text-pink-600 dark:text-pink-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-500'
              }`}
            >
              {l.label}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={showMapTable}
            onClick={() => setShowMapTable(!showMapTable)}
            className={`min-h-[34px] px-2.5 rounded-full text-xs font-semibold border cursor-pointer inline-flex items-center gap-1 ${
              showMapTable
                ? 'hive-gradient-bg text-white border-transparent'
                : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {showMapTable ? <MapIcon className="w-3.5 h-3.5" aria-hidden="true" /> : <Table2 className="w-3.5 h-3.5" aria-hidden="true" />}
            {showMapTable ? 'Show Map' : 'Table View'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="success">✓ Resilience {metrics.resilienceScore}/100</Badge>
          <Badge variant="info">● ETA {metrics.avgResponseTimeMin}m (vs {metrics.baselineResponseTimeMin}m)</Badge>
          <Badge variant="warning">◆ Reroutes: {metrics.routesReplanned}</Badge>
          <Badge variant="critical">▲ Waiting SOS: {metrics.pendingSosCount}</Badge>
        </div>
      </div>

      <div className="lg:hidden grid grid-cols-4 gap-1.5 rounded-xl glass-panel p-1.5">
        {(['map', 'agents', 'orders', 'fleet'] as MobileTab[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMobileTab(tab)}
            className={`min-h-[44px] rounded-lg text-xs font-bold capitalize cursor-pointer ${
              mobileTab === tab ? 'hive-gradient-bg text-white' : 'text-slate-500 dark:text-slate-300'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-[540px]">
        <section
          aria-label="Swarm Agents and Debate"
          className={`lg:col-span-3 flex flex-col gap-3 ${mobileTab === 'agents' ? 'flex' : 'hidden lg:flex'}`}
        >
          <AgentStatusList agents={Object.values(agents)} tick={tick} />
          <SwarmDebateFeed
            messages={[...debateMessages].reverse().slice(0, 14)}
            totalCount={debateMessages.length}
            onExplain={openExplanation}
          />
        </section>

        <section
          aria-label="Live Operations Map"
          className={`lg:col-span-6 flex flex-col ${mobileTab === 'map' ? 'flex' : 'hidden lg:flex'}`}
        >
          {showMapTable ? (
            <MapAccessibleTable
              hazards={hazards}
              sosRequests={sosRequests}
              vehicles={vehicles}
              tick={tick}
            />
          ) : (
            <Card className="p-2 flex-1 flex flex-col min-h-[420px] lg:min-h-[600px]">
              <SwarmMap heightClass="h-[440px] lg:h-full min-h-[440px]" />
            </Card>
          )}
        </section>

        <OrdersAndSosPanel
          orders={[...orders].reverse().slice(0, 10)}
          totalOrdersCount={orders.length}
          topPendingSos={topPendingSos}
          activeFleet={vehicles.filter((v) => v.status === 'en_route').slice(0, 6)}
          restockOrders={restockOrders}
          mobileTab={mobileTab}
          onExplain={openExplanation}
          onApprove={approveOrder}
          onReject={rejectOrder}
          onDispatchSos={dispatchNearestToSos}
        />
      </div>

      <TimeMachineBar
        tick={tick}
        maxRecordedTick={maxRecordedTick}
        isPlaying={isPlaying}
        speed={speed}
        onTogglePlay={togglePlay}
        onSpeedChange={setSpeed}
        onReset={() => loadScenario(scenarioId)}
        onScrub={scrubToTick}
      />
    </div>
  );
}
