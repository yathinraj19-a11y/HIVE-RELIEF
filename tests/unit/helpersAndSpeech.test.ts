import { describe, expect, it, vi } from 'vitest';
import { getHazardColor, getVehicleColor, getVehicleTag } from '@/lib/mapHelpers';
import { startVoiceRecognition } from '@/lib/speech';

describe('Map Helpers & Speech Recognition Helper', () => {
  it('returns distinct colors and tags for hazards and vehicles', () => {
    expect(getHazardColor('flood')).toBe('#06b6d4');
    expect(getHazardColor('cyclone')).toBe('#a855f7');
    expect(getHazardColor('earthquake')).toBe('#f59e0b');
    expect(getHazardColor('wildfire')).toBe('#f43f5e');

    expect(getVehicleColor('truck', 'blocked')).toBe('#f43f5e');
    expect(getVehicleColor('van', 'en_route')).toBe('#ec4899');
    expect(getVehicleColor('truck', 'available')).toBe('#3b82f6');
    expect(getVehicleColor('van', 'available')).toBe('#10b981');
    expect(getVehicleColor('boat', 'available')).toBe('#06b6d4');
    expect(getVehicleColor('drone', 'available')).toBe('#f59e0b');

    expect(getVehicleTag('truck')).toBe('T');
    expect(getVehicleTag('van')).toBe('V');
    expect(getVehicleTag('boat')).toBe('B');
    expect(getVehicleTag('drone')).toBe('D');
  });

  it('invokes fallback when SpeechRecognition is unavailable and processes transcripts when available', () => {
    const onUnsupported = vi.fn();
    const onTranscript = vi.fn();
    const onListeningChange = vi.fn();

    startVoiceRecognition({
      lang: 'en-IN',
      onTranscript,
      onListeningChange,
      onUnsupported,
    });
    expect(onUnsupported).toHaveBeenCalledTimes(1);

    let capturedOnResult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void = () => {};
    let capturedOnEnd: () => void = () => {};

    class MockSpeechRec {
      lang = '';
      set onresult(fn: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) {
        capturedOnResult = fn;
      }
      onerror = () => {};
      set onend(fn: () => void) {
        capturedOnEnd = fn;
      }
      start() {}
    }

    (window as unknown as { SpeechRecognition?: typeof MockSpeechRec }).SpeechRecognition =
      MockSpeechRec;

    startVoiceRecognition({
      lang: 'en-US',
      onTranscript,
      onListeningChange,
      onUnsupported,
    });

    expect(onListeningChange).toHaveBeenCalledWith(true);
    capturedOnResult({ results: [[{ transcript: 'show flooded zones' }]] });
    capturedOnEnd();

    expect(onTranscript).toHaveBeenCalledWith('show flooded zones');
    expect(onListeningChange).toHaveBeenCalledWith(false);

    delete (window as unknown as { SpeechRecognition?: typeof MockSpeechRec }).SpeechRecognition;
  });
});

