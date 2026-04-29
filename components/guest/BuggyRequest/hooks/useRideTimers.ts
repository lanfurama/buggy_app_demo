// Migrated from hooks/useRideTimers.ts
import { useState, useEffect } from 'react';
import { BuggyStatus, RideRequest } from '../types';

interface UseRideTimersResult {
  elapsedTime: number;       // seconds since SEARCHING started
  arrivingElapsedTime: number; // seconds since driver accepted (ASSIGNED/ARRIVING)
}

export const useRideTimers = (activeRide: RideRequest | undefined): UseRideTimersResult => {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [arrivingElapsedTime, setArrivingElapsedTime] = useState(0);

  useEffect(() => {
    if (!activeRide) { setElapsedTime(0); setArrivingElapsedTime(0); return; }

    const now = Date.now();
    const clampedStart = (ts: number | undefined) =>
      !ts || ts > now || ts < now - 86_400_000 ? now : ts;

    if (activeRide.status === BuggyStatus.SEARCHING) {
      setArrivingElapsedTime(0);
      const start = clampedStart(activeRide.timestamp);
      const update = () => setElapsedTime(Math.max(0, Math.floor((Date.now() - start) / 1000)));
      update();
      const id = setInterval(update, 1000);
      return () => clearInterval(id);
    }

    if (activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING) {
      setElapsedTime(0);
      const start = clampedStart(activeRide.confirmedAt);
      const update = () => setArrivingElapsedTime(Math.max(0, Math.floor((Date.now() - start) / 1000)));
      update();
      const id = setInterval(update, 1000);
      return () => clearInterval(id);
    }

    if (activeRide.status === BuggyStatus.ON_TRIP && activeRide.pickedUpAt) {
      setElapsedTime(0); setArrivingElapsedTime(0);
      // Force re-render every second so trip duration stays live
      const id = setInterval(() => setElapsedTime((p) => (p === 0 ? 1 : 0)), 1000);
      return () => clearInterval(id);
    }

    setElapsedTime(0); setArrivingElapsedTime(0);
  }, [activeRide?.id, activeRide?.status, activeRide?.timestamp, activeRide?.confirmedAt, activeRide?.pickedUpAt]);

  return { elapsedTime, arrivingElapsedTime };
};
