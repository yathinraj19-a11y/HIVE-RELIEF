import { useState } from 'react';
import { REGION_CONFIG } from '@/config/region';
import type { LanguageCode } from '@/data/i18n';
import { BCP47_BY_LANGUAGE } from '@/lib/constants';
import { startVoiceRecognition } from '@/lib/speech';
import type { ValidatedSosInput } from '@/lib/validation';
import { sosFormSchema } from '@/lib/validation';
import type { SOSCategory } from '@/types/swarm';

export interface SosSubmitPayload extends ValidatedSosInput {
  photoDataUrl?: string;
}

/**
 * Custom hook encapsulating Citizen SOS form state, GPS detection, Web Speech API input,
 * photo encoding, and Zod validation/sanitization.
 */
export function useSosForm(params: {
  lang: LanguageCode;
  lowBandwidth: boolean;
  onStatusMessage: (msg: string) => void;
  onSubmitValid: (payload: SosSubmitPayload) => Promise<void> | void;
}) {
  const { lang, lowBandwidth, onStatusMessage, onSubmitValid } = params;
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
    startVoiceRecognition({
      lang: BCP47_BY_LANGUAGE[lang],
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

  return {
    citizenName,
    setCitizenName,
    phone,
    setPhone,
    category,
    setCategory,
    peopleCount,
    setPeopleCount,
    vulnerableCount,
    setVulnerableCount,
    lat,
    lng,
    note,
    setNote,
    photoDataUrl,
    listening,
    errors,
    handleGeolocate,
    handleVoiceInput,
    handlePhotoUpload,
    handleSubmit,
  };
}

