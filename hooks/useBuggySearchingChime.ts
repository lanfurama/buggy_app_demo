// Plays a periodic chime while the guest's buggy status is SEARCHING
import { useRef, useEffect } from 'react';
import { BuggyStatus } from '../types';
import { playGuestChimeOnly } from '../utils/buggyUtils';

export function useBuggySearchingChime(buggyStatus: BuggyStatus | null): void {
  const chimeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastChimeTimeRef = useRef<number>(0);

  useEffect(() => {
    const soundEnabled = localStorage.getItem('guest_sound_enabled') !== 'false';
    if (chimeIntervalRef.current) {
      clearInterval(chimeIntervalRef.current);
      chimeIntervalRef.current = null;
    }
    if (buggyStatus !== BuggyStatus.SEARCHING || !soundEnabled) return;
    const now = Date.now();
    if (now - lastChimeTimeRef.current > 2000) {
      playGuestChimeOnly(soundEnabled);
      lastChimeTimeRef.current = now;
    }
    chimeIntervalRef.current = setInterval(() => {
      const currentSoundEnabled = localStorage.getItem('guest_sound_enabled') !== 'false';
      if (currentSoundEnabled && buggyStatus === BuggyStatus.SEARCHING) {
        playGuestChimeOnly(currentSoundEnabled);
        lastChimeTimeRef.current = Date.now();
      }
    }, 5000);
    return () => {
      if (chimeIntervalRef.current) {
        clearInterval(chimeIntervalRef.current);
        chimeIntervalRef.current = null;
      }
    };
  }, [buggyStatus]);
}
