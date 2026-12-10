/**
 * Starts browser Web Speech API recognition when available, or invokes `onUnsupported`
 * so emergency voice UX gracefully falls back in headless or restricted environments.
 * @param lang BCP-47 language tag (e.g. 'en-IN', 'hi-IN').
 * @param onTranscript Callback receiving recognized speech transcript.
 * @param onListeningChange Callback tracking microphone listening state.
 * @param onUnsupported Fallback callback when SpeechRecognition is unavailable.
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

  type SpeechRecCtor = new () => {
    lang: string;
    onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
    onerror: () => void;
    onend: () => void;
    start: () => void;
  };

  const w = window as unknown as {
    SpeechRecognition?: SpeechRecCtor;
    webkitSpeechRecognition?: SpeechRecCtor;
  };
  const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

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

