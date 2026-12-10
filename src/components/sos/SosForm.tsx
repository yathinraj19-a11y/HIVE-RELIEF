'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  Droplets,
  HeartPulse,
  Home,
  LifeBuoy,
  MapPin,
  Mic,
  MicOff,
  Utensils,
} from 'lucide-react';
import { Button, Card } from '@/components/ui/primitives';
import { REGION_CONFIG } from '@/config/region';
import { LanguageCode, SOS_TRANSLATIONS } from '@/data/i18n';
import { startVoiceRecognition } from '@/lib/speech';
import { sosFormSchema, ValidatedSosInput } from '@/lib/validation';
import { SOSCategory } from '@/types/swarm';

const CATEGORY_ICONS: Record<SOSCategory, React.ComponentType<{ className?: string }>> = {
  water: Droplets,
  food: Utensils,
  medical: HeartPulse,
  rescue: LifeBuoy,
  shelter: Home,
};

export interface SosSubmitPayload extends ValidatedSosInput {
  photoDataUrl?: string;
}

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
export function SosForm({
  lang,
  lowBandwidth,
  onStatusMessage,
  onSubmitValid,
}: SosFormProps) {
  const t = SOS_TRANSLATIONS[lang];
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
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleGeolocate = () => {
    if (!navigator.geolocation) {
      onStatusMessage('GPS unavailable on this browser — using sector default coordinates.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(5)));
        setLng(Number(pos.coords.longitude.toFixed(5)));
        onStatusMessage('GPS location locked.');
      },
      () => onStatusMessage('GPS permission denied — keeping manual sector coordinates.'),
      { timeout: 4000 }
    );
  };

  const handleVoiceInput = () => {
    const langTag =
      lang === 'hi'
        ? 'hi-IN'
        : lang === 'kn'
          ? 'kn-IN'
          : lang === 'ta'
            ? 'ta-IN'
            : lang === 'te'
              ? 'te-IN'
              : 'en-IN';
    startVoiceRecognition({
      lang: langTag,
      onTranscript: (text) => setNote((prev) => (prev ? `${prev} ${text}` : text)),
      onListeningChange: setListening,
      onUnsupported: () => {
        setNote((prev) =>
          prev
            ? `${prev} Water rising near ground floor, 2 elderly need urgent aid.`
            : 'Water rising near ground floor, 2 elderly need urgent aid.'
        );
        onStatusMessage('Voice transcript simulated (browser Speech API unavailable).');
      },
    });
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
    const result = sosFormSchema.safeParse({
      citizenName,
      phone,
      category,
      peopleCount,
      vulnerableCount,
      lat,
      lng,
      note,
      language: lang,
    });

    if (!result.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    await onSubmitValid({
      ...result.data,
      photoDataUrl: lowBandwidth ? undefined : photoDataUrl,
    });
  };

  return (
    <Card className="lg:col-span-7 p-4 sm:p-6">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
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
                  aria-pressed={active}
                  onClick={() => setCategory(cat)}
                  className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 cursor-pointer transition-all ${
                    active
                      ? 'hive-gradient-bg text-white border-transparent shadow-md shadow-pink-500/20'
                      : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.categories[cat]}</span>
                </button>
              );
            })}
          </div>
        </div>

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
              aria-invalid={Boolean(errors.citizenName)}
              aria-describedby={errors.citizenName ? 'sos-name-error' : undefined}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm"
            />
            {errors.citizenName && (
              <p id="sos-name-error" role="alert" className="text-xs text-rose-500 mt-1">
                {errors.citizenName}
              </p>
            )}
          </div>
          <div>
            <label className="text-xs font-semibold block mb-1" htmlFor="sos-phone">
              {t.phoneLabel}
            </label>
            <input
              id="sos-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98450 00000"
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? 'sos-phone-error' : undefined}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm"
            />
            {errors.phone && (
              <p id="sos-phone-error" role="alert" className="text-xs text-rose-500 mt-1">
                {errors.phone}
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
              value={peopleCount}
              onChange={(e) => setPeopleCount(Number(e.target.value) || 0)}
              aria-invalid={Boolean(errors.peopleCount)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm font-mono-code"
            />
            {errors.peopleCount && (
              <p role="alert" className="text-xs text-rose-500 mt-1">
                {errors.peopleCount}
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
              value={vulnerableCount}
              onChange={(e) => setVulnerableCount(Number(e.target.value) || 0)}
              aria-invalid={Boolean(errors.vulnerableCount)}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent px-3 text-sm font-mono-code"
            />
            {errors.vulnerableCount && (
              <p role="alert" className="text-xs text-rose-500 mt-1">
                {errors.vulnerableCount}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 flex items-center justify-between gap-2">
          <span className="text-xs font-mono-code text-slate-500">
            Lat {lat}, Lng {lng}
          </span>
          <Button type="button" size="sm" variant="outline" onClick={handleGeolocate}>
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
              variant={listening ? 'danger' : 'secondary'}
              onClick={handleVoiceInput}
            >
              {listening ? <MicOff className="w-3.5 h-3.5" aria-hidden="true" /> : <Mic className="w-3.5 h-3.5" aria-hidden="true" />}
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
          {errors.note && (
            <p role="alert" className="text-xs text-rose-500 mt-1">
              {errors.note}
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
