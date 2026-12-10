import type {} from '@/types/speech';

/**
 * Starts browser Web Speech API recognition when available, or invokes `onUnsupported`
 * so emergency voice UX gracefully falls back in headless or restricted environments.
 * @param params Recognition language tag and event callbacks.
 */
export function startVoiceRecognition(params: {
  lang: string;
  onTranscript: (text: string) => void;
  onListeningChange: (listening: boolean) => void;
  onUnsupported: () => void;
}): void {
  if (typeof window === 'undefined') {
    params.onUnsupported();
    return;
  }

  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    params.onUnsupported();
    return;
  }

  const rec = new SpeechRec();
  rec.lang = params.lang;
  params.onListeningChange(true);
  rec.onresult = (e) => {
    const text = e.results[0]?.[0]?.transcript;
    if (text) params.onTranscript(text);
  };
  rec.onerror = () => params.onListeningChange(false);
  rec.onend = () => params.onListeningChange(false);
  rec.start();
}
