import { useMemo, useState } from 'react';
import { getErrorMessage } from '@/lib/errors';
import { startVoiceRecognition } from '@/lib/speech';
import { useSwarmStore } from '@/store/useSwarmStore';

/**
 * Custom hook encapsulating Command Center voice command dispatch, shareable URL copy,
 * and priority pending SOS queue sorting.
 */
export function useCommandCenterActions() {
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);

  const scenarioId = useSwarmStore((s) => s.scenarioId);
  const autonomyLevel = useSwarmStore((s) => s.autonomyLevel);
  const tick = useSwarmStore((s) => s.tick);
  const isPlaying = useSwarmStore((s) => s.isPlaying);
  const sosRequests = useSwarmStore((s) => s.sosRequests);
  const togglePlay = useSwarmStore((s) => s.togglePlay);
  const triggerDisasterSpike = useSwarmStore((s) => s.triggerDisasterSpike);
  const setLayerVisibility = useSwarmStore((s) => s.setLayerVisibility);
  const dispatchNearestToSos = useSwarmStore((s) => s.dispatchNearestToSos);

  const topPendingSos = useMemo(
    () =>
      sosRequests
        .filter((s) => s.createdTick <= tick && (s.status === 'pending' || s.status === 'triaged'))
        .sort((a, b) => b.urgencyScore - a.urgencyScore)
        .slice(0, 6),
    [sosRequests, tick]
  );

  const handleVoiceCommand = () => {
    startVoiceRecognition({
      lang: 'en-US',
      onListeningChange: (listening) => {
        setVoiceListening(listening);
        if (!listening) setTimeout(() => setVoiceFeedback(null), 4000);
      },
      onTranscript: (transcript) => {
        const cmd = transcript.toLowerCase();
        setVoiceFeedback(`Heard: "${cmd}"`);
        if (cmd.includes('flood') || cmd.includes('hazard')) {
          setLayerVisibility('hazards', true);
          setLayerVisibility('blockedRoads', true);
        } else if (cmd.includes('dispatch') || cmd.includes('nearest')) {
          if (topPendingSos[0]) dispatchNearestToSos(topPendingSos[0].id);
        } else if (cmd.includes('trigger')) {
          triggerDisasterSpike();
        } else if (cmd.includes('play') || cmd.includes('start')) {
          if (!isPlaying) togglePlay();
        } else if (cmd.includes('pause') || cmd.includes('stop')) {
          if (isPlaying) togglePlay();
        }
      },
      onUnsupported: () => {
        setLayerVisibility('hazards', true);
        if (topPendingSos[0]) {
          const unit = dispatchNearestToSos(topPendingSos[0].id);
          setVoiceFeedback(
            unit
              ? `Voice Sim: Dispatched ${unit} to ${topPendingSos[0].id}`
              : 'Voice Sim: Highlighted flood hazard zones'
          );
        } else {
          setVoiceFeedback('Voice Sim: Highlighted flooded zones');
        }
        setTimeout(() => setVoiceFeedback(null), 4000);
      },
    });
  };

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}/command-center?scenario=${scenarioId}&autonomy=${autonomyLevel}&tick=${tick}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2500);
    } catch (err: unknown) {
      setVoiceFeedback(`Share link copy unavailable: ${getErrorMessage(err)}`);
      setTimeout(() => setVoiceFeedback(null), 3500);
    }
  };

  return {
    voiceListening,
    voiceFeedback,
    copiedShare,
    topPendingSos,
    handleVoiceCommand,
    handleCopyShareLink,
  };
}

