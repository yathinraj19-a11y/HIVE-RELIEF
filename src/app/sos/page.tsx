'use client';

import { useMemo, useState } from 'react';
import { CheckCircle2, Globe, Radio, WifiOff } from 'lucide-react';
import { SosForm, SosSubmitPayload } from '@/components/sos/SosForm';
import { SosLiveTracker } from '@/components/sos/SosLiveTracker';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { LANGUAGE_OPTIONS, LanguageCode, SOS_TRANSLATIONS } from '@/data/i18n';
import { clearOfflineSosQueue, enqueueOfflineSos, getQueuedOfflineSos } from '@/lib/offlineQueue';
import { useSwarmStore } from '@/store/useSwarmStore';

/**
 * Mobile-first, offline-capable Citizen SOS Portal with multilingual UI and live rescue tracker.
 */
export default function CitizenSosPortalPage() {
  const [lang, setLang] = useState<LanguageCode>('en');
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const submitCitizenSos = useSwarmStore((s) => s.submitCitizenSos);
  const syncOfflineSosBatch = useSwarmStore((s) => s.syncOfflineSosBatch);
  const setOfflineQueueCount = useSwarmStore((s) => s.setOfflineQueueCount);
  const offlineQueueCount = useSwarmStore((s) => s.offlineQueueCount);
  const lastSubmittedSosId = useSwarmStore((s) => s.lastSubmittedSosId);
  const sosRequests = useSwarmStore((s) => s.sosRequests);
  const vehicles = useSwarmStore((s) => s.vehicles);
  const orders = useSwarmStore((s) => s.orders);

  const t = SOS_TRANSLATIONS[lang];

  const trackedSos = useMemo(
    () => sosRequests.find((s) => s.id === lastSubmittedSosId) ?? sosRequests[0],
    [lastSubmittedSosId, sosRequests]
  );

  const assignedVehicle = useMemo(
    () => vehicles.find((v) => v.id === trackedSos?.assignedVehicleId),
    [trackedSos, vehicles]
  );

  const assignedOrder = useMemo(
    () => orders.find((o) => o.id === trackedSos?.assignedOrderId),
    [orders, trackedSos]
  );

  const handleSubmitValid = async (payload: SosSubmitPayload) => {
    const isOffline = simulateOffline || (typeof navigator !== 'undefined' && !navigator.onLine);
    const medicalSeverity = payload.category === 'medical' || payload.category === 'rescue' ? 5 : 3;

    if (isOffline) {
      await enqueueOfflineSos({
        localId: `off-${Date.now()}`,
        citizenName: payload.citizenName,
        phone: payload.phone,
        lat: payload.lat,
        lng: payload.lng,
        category: payload.category,
        peopleCount: payload.peopleCount,
        vulnerableCount: payload.vulnerableCount,
        medicalSeverity,
        note: payload.note || 'Offline emergency beacon',
        language: payload.language,
        photoDataUrl: payload.photoDataUrl,
        queuedAt: new Date().toISOString(),
      });
      const q = await getQueuedOfflineSos();
      setOfflineQueueCount(q.length);
      setStatusBanner(t.queuedOfflineMsg);
      return;
    }

    const created = submitCitizenSos({
      citizenName: payload.citizenName,
      phone: payload.phone,
      lat: payload.lat,
      lng: payload.lng,
      category: payload.category,
      peopleCount: payload.peopleCount,
      vulnerableCount: payload.vulnerableCount,
      medicalSeverity,
      note: payload.note || `${payload.category} assistance requested via Citizen Portal`,
      language: payload.language,
      photoDataUrl: payload.photoDataUrl,
    });
    setStatusBanner(`SOS ${created.id} submitted & triaged (Urgency ${created.urgencyScore}/100)!`);
  };

  const handleManualSync = async () => {
    const queued = await getQueuedOfflineSos();
    if (queued.length === 0) return;
    const count = syncOfflineSosBatch(queued);
    await clearOfflineSosQueue();
    setSimulateOffline(false);
    setStatusBanner(`Synced ${count} queued offline SOS request(s) to Swarm Orchestrator!`);
  };

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 space-y-5">
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Badge variant="critical">
              <Radio className="w-3 h-3" aria-hidden="true" /> Citizen Lifeline PWA
            </Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1.5">{t.title}</h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              {t.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 min-h-[44px]">
            <Globe className="w-4 h-4 text-pink-500" aria-hidden="true" />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
              aria-label="Select portal language"
              className="bg-transparent text-xs font-semibold outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-slate-900 text-white">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={lowBandwidth}
              onChange={(e) => setLowBandwidth(e.target.checked)}
              className="accent-pink-500 w-4 h-4"
            />
            {t.lowBandwidth}
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={simulateOffline}
              onChange={(e) => setSimulateOffline(e.target.checked)}
              className="accent-amber-500 w-4 h-4"
            />
            <WifiOff className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            {t.simulateOffline}
          </label>

          {offlineQueueCount > 0 && (
            <Button size="sm" variant="primary" onClick={handleManualSync} className="ml-auto">
              Sync {offlineQueueCount} Queued SOS
            </Button>
          )}
        </div>
      </Card>

      {statusBanner && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          {statusBanner}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SosForm
          lang={lang}
          lowBandwidth={lowBandwidth}
          onStatusMessage={setStatusBanner}
          onSubmitValid={handleSubmitValid}
        />
        <SosLiveTracker
          title={t.liveTracker}
          trackedSos={trackedSos}
          assignedVehicle={assignedVehicle}
          assignedOrder={assignedOrder}
        />
      </div>
    </div>
  );
}
