// Counts elapsed seconds while guest status is SEARCHING, using adaptive polling
import { useCallback, MutableRefObject } from 'react';
import { BuggyStatus, UserRole } from '../types';
import { useAdaptivePolling } from './useAdaptivePolling';

interface Params {
  user: { role: UserRole; roomNumber?: string } | null;
  buggyStatus: BuggyStatus | null;
  isOnBuggyPage: boolean;
  activeRideTimestampRef: MutableRefObject<number | null>;
  prevBuggyWaitTimeRef: MutableRefObject<number>;
  setBuggyWaitTime: (t: number) => void;
}

export function useBuggyWaitTimer({
  user, buggyStatus, isOnBuggyPage, activeRideTimestampRef, prevBuggyWaitTimeRef, setBuggyWaitTime,
}: Params): void {
  const updateWaitTime = useCallback(() => {
    if (
      !user || user.role !== UserRole.GUEST || !user.roomNumber ||
      buggyStatus !== BuggyStatus.SEARCHING || activeRideTimestampRef.current === null
    ) {
      if (prevBuggyWaitTimeRef.current !== 0) {
        prevBuggyWaitTimeRef.current = 0;
        setBuggyWaitTime(0);
      }
      return;
    }
    const elapsed = Math.max(0, Math.floor((Date.now() - activeRideTimestampRef.current) / 1000));
    if (elapsed !== prevBuggyWaitTimeRef.current) {
      prevBuggyWaitTimeRef.current = elapsed;
      setBuggyWaitTime(elapsed);
    }
  }, [user, buggyStatus, activeRideTimestampRef, prevBuggyWaitTimeRef, setBuggyWaitTime]);

  useAdaptivePolling(updateWaitTime, {
    enabled: !!(user && user.role === UserRole.GUEST && buggyStatus === BuggyStatus.SEARCHING),
    activeInterval: isOnBuggyPage ? 1000 : 5000,
    idleInterval: 5000,
    backgroundInterval: 30000,
  });
}
