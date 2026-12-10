'use client';

import { AlertTriangle, Camera, MapPin, Mic, MicOff } from 'lucide-react';
import { SosCategoryGrid } from '@/components/sos/SosCategoryGrid';
import { Button, Card } from '@/components/ui/primitives';
import { LanguageCode, SOS_TRANSLATIONS } from '@/data/i18n';
import { SosSubmitPayload, useSosForm } from '@/hooks/useSosForm';

export type { SosSubmitPayload };

interface SosFormProps {
  lang: LanguageCode;
  lowBandwidth: boolean;
  onStatusMessage: (msg: string) => void;
  onSubmitValid: (payload: SosSubmitPayload) => Promise<void> | void;
}

/**
 * Validated, sanitized, multilingual Citizen SOS submission form with voice input,
 * GPS auto-detection, optional scene photo, and accessible inline validation errors.
 */
export function SosForm({ lang, lowBandwidth, onStatusMessage, onSubmitValid }: SosFormProps) {
  const t = SOS_TRANSLATIONS[lang];
  const f = useSosForm({ lang, lowBandwidth, onStatusMessage, onSubmitValid });

  return (
    <Card className="lg:col-span-7 p-4 sm:p-6">
      <form onSubmit={f.handleSubmit} noValidate className="space-y-4">
        <SosCategoryGrid
          label={t.category}
          selected={f.category}
          categoryLabels={t.categories}
          onSelect={f.setCategory}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold block mb-1" htmlFor="sos-name">
              {t.nameLabel}
            </label>
            <input
              id="sos-name"
              value={f.citizenName}
              onChange={(e) => f.setCitizenName(e.target.value)}
              placeholder="e.g. Anitha Murthy"
              aria-invalid={Boolean(f.errors.citizenName)}
              aria-describedby={f.errors.citizenName ? 'sos-name-error' : undefined}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm"
            />
            {f.errors.citizenName && (
              <p id="sos-name-error" role="alert" className="text-xs text-rose-500 mt-1">
                {f.errors.citizenName}
              </p>
            )}
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1" htmlFor="sos-phone">
              {t.phoneLabel}
            </label>
            <input
              id="sos-phone"
              value={f.phone}
              onChange={(e) => f.setPhone(e.target.value)}
              placeholder="+91 98450 00000"
              aria-invalid={Boolean(f.errors.phone)}
              aria-describedby={f.errors.phone ? 'sos-phone-error' : undefined}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm"
            />
            {f.errors.phone && (
              <p id="sos-phone-error" role="alert" className="text-xs text-rose-500 mt-1">
                {f.errors.phone}
              </p>
            )}
          </div>
        </div>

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
              value={f.peopleCount}
              onChange={(e) => f.setPeopleCount(Number(e.target.value) || 0)}
              aria-invalid={Boolean(f.errors.peopleCount)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm font-mono-code"
            />
            {f.errors.peopleCount && (
              <p role="alert" className="text-xs text-rose-500 mt-1">
                {f.errors.peopleCount}
              </p>
            )}
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1" htmlFor="sos-vuln">
              {t.vulnerableCount}
            </label>
            <input
              id="sos-vuln"
              type="number"
              min={0}
              max={500}
              value={f.vulnerableCount}
              onChange={(e) => f.setVulnerableCount(Number(e.target.value) || 0)}
              aria-invalid={Boolean(f.errors.vulnerableCount)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm font-mono-code"
            />
            {f.errors.vulnerableCount && (
              <p role="alert" className="text-xs text-rose-500 mt-1">
                {f.errors.vulnerableCount}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
          <span className="text-xs font-mono-code text-slate-500">
            Lat {f.lat}, Lng {f.lng}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={f.handleGeolocate}>
            <MapPin className="w-3.5 h-3.5 text-pink-500" aria-hidden="true" />
            {t.detectGps}
          </Button>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold" htmlFor="sos-note">
              Situation Details
            </label>
            <Button
              type="button"
              size="sm"
              variant={f.listening ? 'danger' : 'secondary'}
              onClick={f.handleVoiceInput}
            >
              {f.listening ? (
                <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Mic className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {f.listening ? t.listening : t.voiceInput}
            </Button>
          </div>
          <textarea
            id="sos-note"
            rows={3}
            value={f.note}
            onChange={(e) => f.setNote(e.target.value)}
            placeholder={t.notesPlaceholder}
            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent p-3 text-sm"
          />
          {f.errors.note && (
            <p role="alert" className="text-xs text-rose-500 mt-1">
              {f.errors.note}
            </p>
          )}
        </div>

        {!lowBandwidth && (
          <div>
            <label className="text-xs font-semibold block mb-1" htmlFor="sos-photo">
              {t.photoLabel}
            </label>
            <label
              htmlFor="sos-photo"
              className="min-h-[44px] px-3 rounded-xl border border-dashed border-slate-400 dark:border-slate-700 flex items-center gap-2 text-xs text-slate-500 cursor-pointer hover:border-pink-500"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              {f.photoDataUrl ? 'Photo attached (click to replace)' : 'Attach photo'}
              <input
                id="sos-photo"
                type="file"
                accept="image/*"
                onChange={f.handlePhotoUpload}
                className="sr-only"
              />
            </label>
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[60px] rounded-2xl hive-gradient-bg text-white font-display font-bold text-lg tracking-wide shadow-xl shadow-pink-500/30 hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
          {t.sendSos}
        </button>
      </form>
    </Card>
  );
}
