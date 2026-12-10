'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Droplets,
  Globe,
  HeartPulse,
  Home,
  LifeBuoy,
  MapPin,
  Mic,
  MicOff,
  Radio,
  Truck,
  Utensils,
  WifiOff,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { REGION_CONFIG } from '@/config/region';
import { LANGUAGE_OPTIONS, LanguageCode, SOS_TRANSLATIONS } from '@/data/i18n';
import { clearOfflineSosQueue, enqueueOfflineSos, getQueuedOfflineSos } from '@/lib/offlineQueue';
import { useSwarmStore } from '@/store/useSwarmStore';
import { SOSCategory } from '@/types/swarm';

const CATEGORY_ICONS: Record<SOSCategory, React.ComponentType<{ className?: string }>> = {
  water: Droplets,
  food: Utensils,
  medical: HeartPulse,
  rescue: LifeBuoy,
  shelter: Home,
};

export default function CitizenSosPortalPage() {
  const [lang, setLang] = useState<LanguageCode>('en');
  const [lowBandwidth, setLowBandwidth] = useState(false);
  const [simulateOffline, setSimulateOffline] = useState(false);

  const [citizenName, setCitizenName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<SOSCategory>('rescue');
  const [peopleCount, setPeopleCount] = useState(4);
  const [vulnerableCount, setVulnerableCount] = useState(1);
  const [lat, setLat] = useState(REGION_CONFIG.center[0]);
  const [lng, setLng] = useState(REGION_CONFIG.center[1]);
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [listening, setListening] = useState(false);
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

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      setStatusBanner('GPS unavailable on this browser — using sector default coordinates.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(5)));
        setLng(Number(pos.coords.longitude.toFixed(5)));
        setStatusBanner('GPS location locked.');
      },
      () => {
        setStatusBanner('GPS permission denied — keeping manual sector coordinates.');
      },
      { timeout: 4000 }
    );
  };

  const handleVoiceInput = () => {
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
      setNote((prev) =>
        prev
          ? `${prev} Water rising near ground floor, 2 elderly need urgent aid.`
          : 'Water rising near ground floor, 2 elderly need urgent aid.'
      );
      setStatusBanner('Voice transcript simulated (browser Speech API unavailable).');
      return;
    }

    const rec = new SpeechRec();
    rec.lang =
      lang === 'hi'
        ? 'hi-IN'
        : lang === 'kn'
          ? 'kn-IN'
          : lang === 'ta'
            ? 'ta-IN'
            : lang === 'te'
              ? 'te-IN'
              : 'en-IN';
    setListening(true);
    rec.onresult = (e) => {
      const text = e.results[0][0].transcript;
      setNote((prev) => (prev ? `${prev} ${text}` : text));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const isOffline = simulateOffline || (typeof navigator !== 'undefined' && !navigator.onLine);
    const medicalSeverity = category === 'medical' || category === 'rescue' ? 5 : 3;

    if (isOffline) {
      await enqueueOfflineSos({
        localId: `off-${Date.now()}`,
        citizenName: citizenName || 'Citizen Reporter',
        phone: phone || '+91-99000-00001',
        lat,
        lng,
        category,
        peopleCount,
        vulnerableCount,
        medicalSeverity,
        note: note || 'Offline emergency beacon',
        language: lang,
        photoDataUrl: lowBandwidth ? undefined : photoDataUrl,
        queuedAt: new Date().toISOString(),
      });
      const q = await getQueuedOfflineSos();
      setOfflineQueueCount(q.length);
      setStatusBanner(t.queuedOfflineMsg);
      return;
    }

    const created = submitCitizenSos({
      citizenName: citizenName || 'Citizen Reporter',
      phone: phone || '+91-99000-00001',
      lat,
      lng,
      category,
      peopleCount,
      vulnerableCount,
      medicalSeverity,
      note: note || `${category} assistance requested via Citizen Portal`,
      language: lang,
      photoDataUrl: lowBandwidth ? undefined : photoDataUrl,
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
      {/* Header + Language & Bandwidth Controls */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Badge variant="critical">
              <Radio className="w-3 h-3" /> Citizen Lifeline PWA
            </Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1.5">{t.title}</h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              {t.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 min-h-[44px]">
              <Globe className="w-4 h-4 text-pink-500" />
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
            <WifiOff className="w-3.5 h-3.5 text-amber-500" />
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
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {statusBanner}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* SOS Form */}
        <Card className="lg:col-span-7 p-4 sm:p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Category Picker */}
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                {t.category}
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(Object.keys(CATEGORY_ICONS) as SOSCategory[]).map((cat) => {
                  const Icon = CATEGORY_ICONS[cat];
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                        active
                          ? 'hive-gradient-bg text-white border-transparent shadow-md shadow-pink-500/20'
                          : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{t.categories[cat]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Name + Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1" htmlFor="sos-name">
                  {t.nameLabel}
                </label>
                <input
                  id="sos-name"
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  placeholder="e.g. Anitha Murthy"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1" htmlFor="sos-phone">
                  {t.phoneLabel}
                </label>
                <input
                  id="sos-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91-98450-00000"
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm"
                />
              </div>
            </div>

            {/* People & Vulnerable */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold block mb-1" htmlFor="sos-people">
                  {t.peopleCount}
                </label>
                <input
                  id="sos-people"
                  type="number"
                  min={1}
                  max={500}
                  value={peopleCount}
                  onChange={(e) => setPeopleCount(Math.max(1, Number(e.target.value)))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm font-mono-code"
                />
              </div>
              <div>
                <label className="text-xs font-semibold block mb-1" htmlFor="sos-vuln">
                  {t.vulnerableCount}
                </label>
                <input
                  id="sos-vuln"
                  type="number"
                  min={0}
                  max={peopleCount}
                  value={vulnerableCount}
                  onChange={(e) => setVulnerableCount(Math.max(0, Number(e.target.value)))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm font-mono-code"
                />
              </div>
            </div>

            {/* GPS Location */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono-code text-slate-500">
                  Lat {lat}, Lng {lng}
                </span>
                <Button type="button" size="sm" variant="outline" onClick={handleGeolocate}>
                  <MapPin className="w-3.5 h-3.5 text-pink-500" />
                  {t.detectGps}
                </Button>
              </div>
            </div>

            {/* Voice Input + Note */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold" htmlFor="sos-note">
                  Situation Details
                </label>
                <Button
                  type="button"
                  size="sm"
                  variant={listening ? 'danger' : 'secondary'}
                  onClick={handleVoiceInput}
                >
                  {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  {listening ? t.listening : t.voiceInput}
                </Button>
              </div>
              <textarea
                id="sos-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.notesPlaceholder}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-3 text-sm"
              />
            </div>

            {/* Optional Photo (hidden in low-bandwidth mode) */}
            {!lowBandwidth && (
              <div>
                <label className="text-xs font-semibold block mb-1" htmlFor="sos-photo">
                  {t.photoLabel}
                </label>
                <label
                  htmlFor="sos-photo"
                  className="min-h-[44px] px-3 rounded-xl border border-dashed border-slate-400 dark:border-slate-700 flex items-center gap-2 text-xs text-slate-500 cursor-pointer hover:border-pink-500"
                >
                  <Camera className="w-4 h-4" />
                  {photoDataUrl ? 'Photo attached (click to replace)' : 'Attach photo'}
                  <input
                    id="sos-photo"
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            )}

            {/* Giant SOS Button */}
            <button
              type="submit"
              className="w-full min-h-[60px] rounded-2xl hive-gradient-bg text-white font-display font-bold text-lg tracking-wide shadow-xl shadow-pink-500/30 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
            >
              <AlertTriangle className="w-6 h-6" />
              {t.sendSos}
            </button>
          </form>
        </Card>

        {/* Live Status Tracker */}
        <Card className="lg:col-span-5 p-4 sm:p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <Truck className="w-5 h-5 text-pink-500" />
              {t.liveTracker}
            </h2>
            {trackedSos && <Badge variant="info">{trackedSos.id}</Badge>}
          </div>

          {trackedSos ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-slate-500">Status</span>
                  <Badge
                    variant={
                      trackedSos.status === 'fulfilled'
                        ? 'success'
                        : trackedSos.status === 'en_route'
                          ? 'warning'
                          : 'info'
                    }
                  >
                    {trackedSos.status.replace('_', ' ').toUpperCase()}
                  </Badge>
                </div>
                <p className="font-display text-xl font-bold">
                  {assignedVehicle
                    ? `${assignedVehicle.callsign} (${assignedVehicle.type}) is ${
                        assignedVehicle.etaMinutes || assignedOrder?.route.durationMin || 8
                      } min away`
                    : 'Swarm Orchestrator assigning nearest safe vehicle...'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Category: <strong>{trackedSos.category.toUpperCase()}</strong> •{' '}
                  {trackedSos.peopleCount} people • Urgency Score{' '}
                  <span className="font-mono-code font-bold text-pink-500">
                    {trackedSos.urgencyScore}/100
                  </span>
                </p>
              </div>

              {assignedOrder && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1.5">
                  <div className="font-bold">Dispatch Route Telemetry</div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Origin: {assignedOrder.fromFacilityName}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400">
                    Distance: {assignedOrder.route.distanceKm} km • Corridor Risk:{' '}
                    {assignedOrder.riskScore.toFixed(2)}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Swarm Urgency Breakdown
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-100 dark:bg-slate-900 p-2.5">
                    People Factor: <strong>{trackedSos.urgencyBreakdown.peopleScore}/25</strong>
                  </div>
                  <div className="rounded-lg bg-slate-100 dark:bg-slate-900 p-2.5">
                    Vulnerability: <strong>{trackedSos.urgencyBreakdown.vulnerabilityScore}/25</strong>
                  </div>
                  <div className="rounded-lg bg-slate-100 dark:bg-slate-900 p-2.5">
                    Medical Need: <strong>{trackedSos.urgencyBreakdown.medicalScore}/35</strong>
                  </div>
                  <div className="rounded-lg bg-slate-100 dark:bg-slate-900 p-2.5">
                    Wait Escalation: <strong>{trackedSos.urgencyBreakdown.waitTimeScore}/15</strong>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Submit an SOS request to track live rescue ETA.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

