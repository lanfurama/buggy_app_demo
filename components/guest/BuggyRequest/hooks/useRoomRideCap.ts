// Migrated from hooks/useRoomRideCap.ts
// Polls the per-room active ride count and exposes whether the room has hit the cap.
// The limit value comes from the backend API response (single source of truth).
import { useState, useEffect, useRef } from 'react';
import { getRoomActiveCount } from '../services/rideRequestService';

const POLL_INTERVAL_MS = 15_000;
const DEFAULT_LIMIT = 3; // fallback only; real value comes from API

export interface RoomRideCapResult {
  activeCount: number;
  limit: number;
  remaining: number;
  isAtLimit: boolean;
  isLoading: boolean;
}

export const useRoomRideCap = (roomNumber: string, skip: boolean): RoomRideCapResult => {
  const [activeCount, setActiveCount] = useState(0);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [isLoading, setIsLoading] = useState(!skip);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    if (skip) { setIsLoading(false); return; }

    let timeoutId: ReturnType<typeof setTimeout>;
    const check = async () => {
      if (!isMountedRef.current) return;
      try {
        const data = await getRoomActiveCount(roomNumber);
        if (isMountedRef.current) {
          setActiveCount(data.activeCount);
          setLimit(data.limit);
          setIsLoading(false);
        }
      } catch { if (isMountedRef.current) setIsLoading(false); }
      if (isMountedRef.current) timeoutId = setTimeout(check, POLL_INTERVAL_MS);
    };

    setIsLoading(true);
    check();
    return () => { isMountedRef.current = false; clearTimeout(timeoutId); };
  }, [roomNumber, skip]);

  return { activeCount, limit, remaining: Math.max(0, limit - activeCount), isAtLimit: activeCount >= limit, isLoading };
};
