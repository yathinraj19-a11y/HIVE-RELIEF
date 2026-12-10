'use client';

import { useState } from 'react';
import { SwarmMap } from '@/components/SwarmMap';
import { AgentStatusList } from '@/components/command-center/AgentStatusList';
import { CommandTopBar } from '@/components/command-center/CommandTopBar';
import { LayerFilterBar } from '@/components/command-center/LayerFilterBar';
import { MapAccessibleTable } from '@/components/command-center/MapAccessibleTable';
import { OrdersAndSosPanel } from '@/components/command-center/OrdersAndSosPanel';
import { SwarmDebateFeed } from '@/components/command-center/SwarmDebateFeed';
import { TimeMachineBar } from '@/components/command-center/TimeMachineBar';
import { Card } from '@/components/ui/primitives';
import { useCommandCenterActions } from '@/hooks/useCommandCenterActions';
import { startScriptedDemo } from '@/lib/demoRunner';
import { exportIncidentCsv, exportIncidentPdf } from '@/lib/exportReport';
import { useSwarmStore } from '@/store/useSwarmStore';

type MobileTab = 'map' | 'agents' | 'orders' | 'fleet';

const MOBILE_TABS: readonly MobileTab[] = ['map', 'agents', 'orders', 'fleet'];

/**
 * Primary multi-agent operations Command Center dashboard.
 */
export default function CommandCenterPage() {
  const [mobileTab, setMobileTab] = useState<MobileTab>('map');
  const [showMapTable, setShowMapTable] = useState(false);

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
  const openExplanation = useSwarmStore((s) => s.openExplanation);
  const approveOrder = useSwarmStore((s) => s.approveOrder);
  const rejectOrder = useSwarmStore((s) => s.rejectOrder);
  const dispatchNearestToSos = useSwarmStore((s) => s.dispatchNearestToSos);

  const actions = useCommandCenterActions();

  return (
    <div className="flex-1 flex flex-col max-w-[1680px] w-full mx-auto px-3 sm:px-5 py-3 gap-3">
      <h1 className="sr-only">HIVE RELIEF Command Center</h1>

      <CommandTopBar
        scenarioId={scenarioId}
        autonomyLevel={autonomyLevel}
        weather={weather}
        useLiveWeather={useLiveWeather}
        voiceListening={actions.voiceListening}
        copiedShare={actions.copiedShare}
        onScenarioChange={loadScenario}
        onTriggerDisaster={triggerDisasterSpike}
        onAutonomyChange={setAutonomyLevel}
        onToggleWeather={() => toggleWeatherSource(!useLiveWeather)}
        onVoiceCommand={actions.handleVoiceCommand}
        onShare={actions.handleCopyShareLink}
        onExportCsv={() => exportIncidentCsv(scenarioName, tick, orders, sosRequests)}
        onExportPdf={() => exportIncidentPdf(scenarioName, tick, metrics, orders, vehicles, facilities)}
        onRunDemo={() => startScriptedDemo()}
      />

      {actions.voiceFeedback && (
        <div role="status" className="rounded-lg bg-pink-500/15 border border-pink-500/40 px-3 py-1.5 text-xs font-semibold text-pink-500">
          {actions.voiceFeedback}
        </div>
      )}

      <LayerFilterBar
        layers={layers}
        showMapTable={showMapTable}
        metrics={metrics}
        onToggleLayer={toggleLayer}
        onToggleTable={() => setShowMapTable(!showMapTable)}
      />

      <div className="lg:hidden grid grid-cols-4 gap-1.5 rounded-xl glass-panel p-1.5">
        {MOBILE_TABS.map((tab) => (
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
          topPendingSos={actions.topPendingSos}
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
