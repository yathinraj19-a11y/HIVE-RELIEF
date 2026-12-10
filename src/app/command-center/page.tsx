'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  Boxes,
  CloudRain,
  Download,
  FileText,
  Layers,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Truck,
  Zap,
} from 'lucide-react';
import { SwarmMap } from '@/components/SwarmMap';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { SCENARIO_PRESETS } from '@/data/scenarios';
import { startScriptedDemo } from '@/lib/demoRunner';
import { exportIncidentCsv, exportIncidentPdf } from '@/lib/exportReport';
import { useSwarmStore } from '@/store/useSwarmStore';
import { AutonomyLevel, MapLayerVisibility } from '@/types/swarm';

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
    const SpeechRec =
      typeof window !== 'undefined'
        ? (window as unknown as {
            SpeechRecognition?: new () => {
              lang: string;
              onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
              onerror: () => void;
              onend: () => void;
              start: () => void;
            };
            webkitSpeechRecognition?: new () => {
              lang: string;
              onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
              onerror: () => void;
              onend: () => void;
              start: () => void;
            };
          }).SpeechRecognition ||
          (window as unknown as {
            webkitSpeechRecognition?: new () => {
              lang: string;
              onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
              onerror: () => void;
              onend: () => void;
              start: () => void;
            };
          }).webkitSpeechRecognition
        : undefined;

    if (!SpeechRec) {
      // Deterministic voice simulation fallback if browser blocks mic or lacks Speech API
      setLayerVisibility('hazards', true);
      if (topPendingSos[0]) {
        const unit = dispatchNearestToSos(topPendingSos[0].id);
        setVoiceFeedback(
          unit
            ? `Voice Sim: Dispatched ${unit} to ${topPendingSos[0].id}`
            : 'Voice Sim: Highlighted flood hazard zones'
        );
      } else {
        setVoiceFeedback('Voice Sim: Highlighted flooded zones');
      }
      setTimeout(() => setVoiceFeedback(null), 4000);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'en-US';
    setVoiceListening(true);
    rec.onresult = (e) => {
      const cmd = e.results[0][0].transcript.toLowerCase();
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
    };
    rec.onerror = () => setVoiceListening(false);
    rec.onend = () => {
      setVoiceListening(false);
      setTimeout(() => setVoiceFeedback(null), 4000);
    };
    rec.start();
  };

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}/command-center?scenario=${scenarioId}&autonomy=${autonomyLevel}&tick=${tick}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch {
      // ignore
    }
  };

  const agentList = Object.values(agents);
  const recentDebate = [...debateMessages].reverse().slice(0, 14);
  const recentOrders = [...orders].reverse().slice(0, 10);
  const activeFleet = vehicles.filter((v) => v.status === 'en_route').slice(0, 6);

  return (
    <div className="flex-1 flex flex-col max-w-[1680px] w-full mx-auto px-3 sm:px-5 py-3 gap-3">
      {/* Top Ops Bar */}
      <Card className="p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={scenarioId}
            onChange={(e) => loadScenario(e.target.value)}
            aria-label="Select disaster scenario"
            className="min-h-[40px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold"
          >
            {SCENARIO_PRESETS.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.name}
              </option>
            ))}
          </select>

          <Button size="sm" variant="danger" onClick={triggerDisasterSpike}>
            <Zap className="w-3.5 h-3.5" />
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
                onClick={() => setAutonomyLevel(lvl)}
                className={`min-h-[34px] px-2.5 rounded-md text-xs font-semibold capitalize cursor-pointer transition-colors ${
                  autonomyLevel === lvl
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
          {/* Weather Pill (Open-Meteo vs Simulated Override) */}
          <button
            type="button"
            onClick={() => toggleWeatherSource(!useLiveWeather)}
            className="min-h-[38px] px-3 rounded-lg border border-cyan-500/30 bg-cyan-500/10 text-xs font-semibold flex items-center gap-1.5 text-cyan-700 dark:text-cyan-300 cursor-pointer"
            title="Click to switch between Open-Meteo live weather and simulated disaster weather"
          >
            <CloudRain className="w-3.5 h-3.5" />
            <span>
              {weather.temperatureC.toFixed(1)}°C • {Math.round(weather.windSpeedKmh)} km/h •{' '}
              {useLiveWeather ? 'Open-Meteo Live' : 'Sim Override'}
            </span>
          </button>

          {/* Voice Command */}
          <Button
            size="sm"
            variant={voiceListening ? 'danger' : 'outline'}
            onClick={handleVoiceCommand}
            title="Voice command: e.g. 'show flooded zones' or 'dispatch nearest truck'"
          >
            {voiceListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{voiceListening ? 'Listening...' : 'Voice Cmd'}</span>
          </Button>

          <Button size="sm" variant="outline" onClick={handleCopyShareLink}>
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{copiedShare ? 'Link Copied' : 'Share'}</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => exportIncidentCsv(scenarioName, tick, orders, sosRequests)}
            title="Export Incident CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">CSV</span>
          </Button>

          <Button
            size="sm"
            variant="outline"
            onClick={() => exportIncidentPdf(scenarioName, tick, metrics, orders, vehicles, facilities)}
            title="Export Incident PDF"
          >
            <FileText className="w-3.5 h-3.5" />
            <span className="hidden md:inline">PDF</span>
          </Button>

          <Button size="sm" variant="primary" onClick={() => startScriptedDemo()}>
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">Run Demo</span>
          </Button>
        </div>
      </Card>

      {voiceFeedback && (
        <div className="rounded-lg bg-pink-500/15 border border-pink-500/40 px-3 py-1.5 text-xs font-semibold text-pink-500">
          {voiceFeedback}
        </div>
      )}

      {/* Map Layer Toggles + Quick KPIs */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mr-1">
            <Layers className="w-3.5 h-3.5" /> Layers:
          </span>
          {LAYER_LABELS.map((l) => (
            <button
              key={l.key}
              type="button"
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
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant="success">Resilience {metrics.resilienceScore}/100</Badge>
          <Badge variant="info">ETA {metrics.avgResponseTimeMin}m (vs {metrics.baselineResponseTimeMin}m)</Badge>
          <Badge variant="warning">Reroutes: {metrics.routesReplanned}</Badge>
          <Badge variant="critical">Waiting SOS: {metrics.pendingSosCount}</Badge>
        </div>
      </div>

      {/* Mobile Bottom-Sheet Tab Switcher (<1024px) */}
      <div className="lg:hidden grid grid-cols-4 gap-1.5 rounded-xl glass-panel p-1.5">
        {(
          [
            { id: 'map', label: 'Map' },
            { id: 'agents', label: 'Agents' },
            { id: 'orders', label: 'Orders' },
            { id: 'fleet', label: 'Fleet' },
          ] as Array<{ id: MobileTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobileTab(tab.id)}
            className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer ${
              mobileTab === tab.id ? 'hive-gradient-bg text-white' : 'text-slate-500 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main 3-Column Operations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-[540px]">
        {/* LEFT PANEL: 6 Agents + Swarm Debate */}
        <section
          aria-label="Swarm Agents and Debate"
          className={`lg:col-span-3 flex flex-col gap-3 ${
            mobileTab === 'agents' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <Card className="p-3 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-pink-500" />
                Swarm Agents (6)
              </h2>
              <span className="text-[11px] font-mono-code text-slate-400">Tick #{tick}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5 max-h-[260px] overflow-y-auto pr-1">
              {agentList.map((ag) => (
                <div
                  key={ag.id}
                  className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2 bg-slate-50/70 dark:bg-slate-900/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: ag.color }}
                      />
                      {ag.shortName}
                    </span>
                    <Badge
                      variant={
                        ag.status === 'Acting'
                          ? 'critical'
                          : ag.status === 'Reasoning'
                            ? 'warning'
                            : ag.status === 'Sensing'
                              ? 'info'
                              : 'default'
                      }
                      className="text-[10px] px-2 py-0"
                    >
                      {ag.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                    {ag.recentOutput}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-3 flex-1 flex flex-col min-h-[280px]">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-amber-500" />
                Swarm Debate Feed
              </h2>
              <Badge variant="outline">{debateMessages.length} msgs</Badge>
            </div>
            <div className="flex-1 max-h-[320px] overflow-y-auto space-y-2 pr-1">
              {recentDebate.map((m) => (
                <div
                  key={m.id}
                  className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5 text-xs bg-slate-50/70 dark:bg-slate-900/50"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge
                      variant={
                        m.severity === 'critical'
                          ? 'critical'
                          : m.severity === 'warning'
                            ? 'warning'
                            : m.severity === 'success'
                              ? 'success'
                              : 'info'
                      }
                      className="text-[10px]"
                    >
                      {m.category}
                    </Badge>
                    <span className="text-[10px] font-mono-code text-slate-400">
                      T+{m.tick * 2}m • {m.timestamp}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-200 leading-snug">{m.message}</p>
                  {m.explanation && (
                    <button
                      type="button"
                      onClick={() => openExplanation(m.explanation!)}
                      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-pink-500 hover:underline cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" /> Explain this decision
                    </button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </section>

        {/* CENTER: INTERACTIVE MAP */}
        <section
          aria-label="Live Operations Map"
          className={`lg:col-span-6 flex flex-col ${
            mobileTab === 'map' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <Card className="p-2 flex-1 flex flex-col min-h-[420px] lg:min-h-[600px]">
            <SwarmMap heightClass="h-[440px] lg:h-full min-h-[440px]" />
          </Card>
        </section>

        {/* RIGHT PANEL: Active Orders, Priority SOS Queue, Fleet & Inventory Alerts */}
        <section
          aria-label="Orders, Fleet, and Inventory Alerts"
          className={`lg:col-span-3 flex flex-col gap-3 ${
            mobileTab === 'orders' || mobileTab === 'fleet' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Priority SOS & Active Orders */}
          <Card
            className={`p-3 space-y-2.5 ${
              mobileTab === 'fleet' ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                Active Orders &amp; Priority SOS
              </h2>
              <Badge variant="info">{orders.length} orders</Badge>
            </div>

            <div className="max-h-[260px] overflow-y-auto space-y-2 pr-1">
              {recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5 text-xs bg-slate-50/70 dark:bg-slate-900/60 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold font-mono-code">
                      {o.id} • {o.vehicleCallsign}
                    </span>
                    <Badge
                      variant={
                        o.status === 'delivered'
                          ? 'success'
                          : o.status === 'pending_approval'
                            ? 'warning'
                            : o.status === 'cancelled'
                              ? 'critical'
                              : 'info'
                      }
                      className="text-[10px]"
                    >
                      {o.status.replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {o.fromFacilityName} → {o.toLabel} • ETA {o.route.durationMin}m (Risk{' '}
                    {o.riskScore.toFixed(2)})
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openExplanation(o.explanation)}
                      className="text-[11px] font-semibold text-pink-500 hover:underline cursor-pointer"
                    >
                      Explain this
                    </button>
                    {o.status === 'pending_approval' && (
                      <>
                        <button
                          type="button"
                          onClick={() => approveOrder(o.id)}
                          className="ml-auto px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-500 font-semibold text-[11px] cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => rejectOrder(o.id)}
                          className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-500 font-semibold text-[11px] cursor-pointer"
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}

              {topPendingSos.map((sos) => (
                <div
                  key={sos.id}
                  className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-2 text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">
                      {sos.id} ({sos.category}) • Score {sos.urgencyScore}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {sos.peopleCount} ppl ({sos.vulnerableCount} vuln.)
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => dispatchNearestToSos(sos.id)}
                    className="shrink-0"
                  >
                    Dispatch
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          {/* Active Fleet + Inventory Alerts */}
          <Card
            className={`p-3 space-y-2.5 flex-1 ${
              mobileTab === 'orders' ? 'hidden lg:block' : 'block'
            }`}
          >
            <h2 className="font-display font-bold text-sm flex items-center gap-1.5">
              <Truck className="w-4 h-4 text-sky-500" />
              Active Fleet &amp; Inventory Alerts
            </h2>

            <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
              {activeFleet.length === 0 ? (
                <p className="text-xs text-slate-500">All dispatched units awaiting next cycle.</p>
              ) : (
                activeFleet.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-lg border border-slate-200/80 dark:border-slate-800 px-2.5 py-1.5 text-xs flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold">{v.callsign}</span>{' '}
                      <span className="text-slate-500">({v.type})</span>
                    </div>
                    <div className="font-mono-code text-[11px]">
                      ETA {v.etaMinutes}m • {Math.round(v.fuelPct)}% fuel
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="text-xs font-bold flex items-center gap-1.5 text-amber-500">
                <Boxes className="w-3.5 h-3.5" />
                Auto-Restock Alerts ({restockOrders.length})
              </div>
              <div className="max-h-[110px] overflow-y-auto space-y-1 pr-1">
                {restockOrders.slice(0, 4).map((r) => (
                  <div
                    key={r.id}
                    className="rounded-md bg-amber-500/10 border border-amber-500/30 px-2 py-1 text-[11px]"
                  >
                    <strong>{r.facilityName}</strong>: +{r.quantity} {r.supplyType} ({r.reason})
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </section>
      </div>

      {/* Bottom: Disaster Time-Machine Slider */}
      <Card className="p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant={isPlaying ? 'secondary' : 'primary'}
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause simulation' : 'Play simulation'}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            {isPlaying ? 'Pause' : 'Play'}
          </Button>

          <div className="inline-flex rounded-lg border border-slate-300 dark:border-slate-700 p-0.5">
            {([1, 5, 20] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                onClick={() => setSpeed(sp)}
                className={`min-h-[34px] px-2.5 rounded-md text-xs font-bold cursor-pointer ${
                  speed === sp ? 'bg-pink-500/20 text-pink-500' : 'text-slate-500'
                }`}
              >
                {sp}x
              </button>
            ))}
          </div>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => loadScenario(scenarioId)}
            title="Reset timeline to T+2m"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex-1 flex items-center gap-3">
          <span className="text-xs font-bold whitespace-nowrap hive-gradient-text">
            Disaster Time-Machine
          </span>
          <input
            type="range"
            min={1}
            max={Math.max(20, maxRecordedTick + 6)}
            value={tick}
            onChange={(e) => scrubToTick(Number(e.target.value))}
            aria-label="Disaster Time-Machine timeline scrubber"
            className="flex-1 accent-pink-500 cursor-pointer"
          />
          <span className="font-mono-code text-xs font-bold whitespace-nowrap">
            T+{tick * 2} min (Tick {tick})
          </span>
        </div>
      </Card>
    </div>
  );
}

