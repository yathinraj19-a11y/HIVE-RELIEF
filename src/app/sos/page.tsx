'use client';

import { CheckCircle2, Globe, Radio, WifiOff } from 'lucide-react';
import { SosForm } from '@/components/sos/SosForm';
import { SosLiveTracker } from '@/components/sos/SosLiveTracker';
import { Badge, Button, Card } from '@/components/ui/primitives';
import { LANGUAGE_OPTIONS } from '@/data/i18n';
import { useCitizenSosPortal } from '@/hooks/useCitizenSosPortal';

/**
 * Mobile-first, offline-capable Citizen SOS Portal with multilingual UI and live rescue tracker.
 */
export default function CitizenSosPortalPage() {
  const portal = useCitizenSosPortal();

  return (
    <div className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 space-y-5">
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <Badge variant="critical">
              <Radio className="w-3 h-3" aria-hidden="true" /> Citizen Lifeline PWA
            </Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1.5">{portal.t.title}</h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
              {portal.t.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-2.5 min-h-[44px]">
            <Globe className="w-4 h-4 text-pink-500" aria-hidden="true" />
            <select
              value={portal.lang}
              onChange={(e) => portal.handleLanguageChange(e.target.value)}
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
              checked={portal.lowBandwidth}
              onChange={(e) => portal.setLowBandwidth(e.target.checked)}
              className="accent-pink-500 w-4 h-4"
            />
            {portal.t.lowBandwidth}
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer min-h-[36px]">
            <input
              type="checkbox"
              checked={portal.simulateOffline}
              onChange={(e) => portal.setSimulateOffline(e.target.checked)}
              className="accent-amber-500 w-4 h-4"
            />
            <WifiOff className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
            {portal.t.simulateOffline}
          </label>

          {portal.offlineQueueCount > 0 && (
            <Button size="sm" variant="primary" onClick={portal.handleManualSync} className="ml-auto">
              Sync {portal.offlineQueueCount} Queued SOS
            </Button>
          )}
        </div>
      </Card>

      {portal.statusBanner && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          {portal.statusBanner}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <SosForm
          lang={portal.lang}
          lowBandwidth={portal.lowBandwidth}
          onStatusMessage={portal.setStatusBanner}
          onSubmitValid={portal.handleSubmitValid}
        />
        <SosLiveTracker
          title={portal.t.liveTracker}
          trackedSos={portal.trackedSos}
          assignedVehicle={portal.assignedVehicle}
          assignedOrder={portal.assignedOrder}
        />
      </div>
    </div>
  );
}
