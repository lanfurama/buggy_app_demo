import { useCallback } from 'react';
import { useVoiceSynthesis } from './useVoiceSynthesis';
import { VOICE_TEMPLATES, LOOPING_EVENTS, buildNewRideText, type VoiceEvent } from '../../../utils/voiceTemplates';

/**
 * Bridge between voice templates and the speech synthesis engine.
 * Events in LOOPING_EVENTS repeat until the next event interrupts.
 * All other events play once.
 */
export function useDriverVoice() {
  const { speak, speakLoop, stop } = useVoiceSynthesis();

  const announceRideEvent = useCallback(
    (event: VoiceEvent, rideData?: { guestCount?: number; notes?: string }) => {
      let text: string;

      if (event === 'NEW_RIDE_REQUEST') {
        text = buildNewRideText(rideData?.guestCount, rideData?.notes);
      } else {
        text = VOICE_TEMPLATES[event];
      }

      if (!text) return;

      if (LOOPING_EVENTS.has(event)) {
        speakLoop(text);
      } else {
        speak(text);
      }
    },
    [speak, speakLoop]
  );

  return { announceRideEvent, stopAnnouncement: stop };
}
