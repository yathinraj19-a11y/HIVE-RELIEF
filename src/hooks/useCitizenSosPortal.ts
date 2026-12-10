import { useMemo, useState } from 'react';
import type { SosSubmitPayload } from '@/components/sos/SosForm';
import { type LanguageCode, SOS_TRANSLATIONS } from '@/data/i18n';
import { getErrorMessage } from '@/lib/errors';
import { clearOfflineSosQueue, enqueueOfflineSos, getQueuedOfflineSos } from '@/lib/offlineQueue';
import { parseLanguageCode } from '@/lib/parsers';
import { useSwarmStore } from '@/store/useSwarmStore';

/**
 * Custom hook encapsulating Citizen SOS Portal state, multilingual selection,
 * IndexedDB offline queuing, manual sync, and live vehicle/order tracking.
 */
export function useCitizenSosPortal() {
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

  const handleLanguageChange = (rawLang: string) => {
    setLang(parseLanguageCode(rawLang, 'en'));
  };

  const handleSubmitValid = async (payload: SosSubmitPayload) => {
    const isOffline = simulateOffline || (typeof navigator !== 'undefined' && !navigator.onLine);
    const medicalSeverity = payload.category === 'medical' || payload.category === 'rescue' ? 5 : 3;

    if (isOffline) {
      try {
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
      } catch (err: unknown) {
        setStatusBanner(`Offline storage error: ${getErrorMessage(err)}`);
      }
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

  return {
    lang,
    t,
    lowBandwidth,
    setLowBandwidth,
    simulateOffline,
    setSimulateOffline,
    statusBanner,
    setStatusBanner,
    offlineQueueCount,
    trackedSos,
    assignedVehicle,
    assignedOrder,
    handleLanguageChange,
    handleSubmitValid,
    handleManualSync,
  };
}

