// Polls the active ride status for a guest and fires audio feedback on status transitions
import { useRef, useCallback, useEffect, MutableRefObject } from 'react';
import { BuggyStatus, UserRole } from '../types';
import { getActiveRideForUser } from '../services/dataService';
import { useAdaptivePolling } from './useAdaptivePolling';
import { playGuestNotificationFeedback } from '../utils/buggyUtils';
import { shouldPlayFeedback } from '../utils/buggyStatusUtils';

interface Params {
  user: { role: UserRole; roomNumber?: string } | null;
  currentView: string;
  setBuggyStatus: (s: BuggyStatus | null) => void;
  setBuggyWaitTime: (t: number) => void;
}

interface PollerRefs {
  activeRideTimestampRef: MutableRefObject<number | null>;
  prevBuggyWaitTimeRef: MutableRefObject<number>;
}

export function useBuggyStatusPoller({ user, currentView, setBuggyStatus, setBuggyWaitTime }: Params): PollerRefs {
  const prevBuggyStatusRef = useRef<BuggyStatus | null>(null);
  const activeRideTimestampRef = useRef<number | null>(null);
  const prevBuggyWaitTimeRef = useRef<number>(0);
  const isCheckingRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  const checkBuggyStatus = useCallback(async () => {
    if (!user || user.role !== UserRole.GUEST || !user.roomNumber) return;
    if (isCheckingRef.current) return;
    isCheckingRef.current = true;
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    const onBuggyPage = currentView === 'BUGGY';
    try {
      const activeRide = await getActiveRideForUser(user.roomNumber);
      if (abortController.signal.aborted) return;
      if (activeRide) {
        const prev = prevBuggyStatusRef.current;
        const next = activeRide.status;
        if (next !== prev) {
          if (!onBuggyPage && shouldPlayFeedback(prev, next)) {
            const sound = localStorage.getItem('guest_sound_enabled') !== 'false';
            const vibrate = localStorage.getItem('guest_vibrate_enabled') !== 'false';
            playGuestNotificationFeedback(sound, vibrate);
          }
          prevBuggyStatusRef.current = next;
          setBuggyStatus(next);
          activeRideTimestampRef.current = activeRide.timestamp;
          if (next !== BuggyStatus.SEARCHING && prevBuggyWaitTimeRef.current !== 0) {
            prevBuggyWaitTimeRef.current = 0;
            setBuggyWaitTime(0);
          }
        } else {
          activeRideTimestampRef.current = activeRide.timestamp;
        }
      } else {
        const prev = prevBuggyStatusRef.current;
        if (prev !== null) {
          if (!onBuggyPage && shouldPlayFeedback(prev, null)) {
            const sound = localStorage.getItem('guest_sound_enabled') !== 'false';
            const vibrate = localStorage.getItem('guest_vibrate_enabled') !== 'false';
            playGuestNotificationFeedback(sound, vibrate);
          }
          prevBuggyStatusRef.current = null;
          setBuggyStatus(null);
          activeRideTimestampRef.current = null;
        }
        if (prevBuggyWaitTimeRef.current !== 0) { prevBuggyWaitTimeRef.current = 0; setBuggyWaitTime(0); }
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Failed to check buggy status:', error);
      if (!abortController.signal.aborted) {
        if (prevBuggyStatusRef.current !== null) {
          prevBuggyStatusRef.current = null; setBuggyStatus(null); activeRideTimestampRef.current = null;
        }
        if (prevBuggyWaitTimeRef.current !== 0) { prevBuggyWaitTimeRef.current = 0; setBuggyWaitTime(0); }
      }
    } finally {
      isCheckingRef.current = false;
      if (abortControllerRef.current === abortController) abortControllerRef.current = null;
    }
  }, [user, currentView, setBuggyStatus, setBuggyWaitTime]);

  useAdaptivePolling(checkBuggyStatus, {
    enabled: !!(user && user.role === UserRole.GUEST),
    activeInterval: 5000,
    idleInterval: 15000,
    backgroundInterval: 30000,
  });

  useEffect(() => {
    if (!user || user.role !== UserRole.GUEST) {
      prevBuggyStatusRef.current = null;
      prevBuggyWaitTimeRef.current = 0;
      activeRideTimestampRef.current = null;
      setBuggyStatus(null);
      setBuggyWaitTime(0);
    }
  }, [user, setBuggyStatus, setBuggyWaitTime]);

  return { activeRideTimestampRef, prevBuggyWaitTimeRef };
}
