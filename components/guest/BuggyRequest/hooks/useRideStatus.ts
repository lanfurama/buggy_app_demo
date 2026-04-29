// Migrated from hooks/useRideStatus.ts
// Notification logic → rideStatusHelpers.ts; shared-rides fetch → rideStatusHelpers.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import { BuggyStatus, RideRequest } from '../types';
import { getActiveRideForUser } from '../services/rideQueryService';
import { getStatusChangeNotification, didRideChange, fetchSharedRidesInfo } from './rideStatusHelpers';

interface Options {
  roomNumber: string;
  onStatusChange?: (prev: BuggyStatus | null, next: BuggyStatus | null) => void;
  onNotification?: (message: string, type: 'success' | 'info' | 'warning') => void;
  playNotificationSound?: () => void;
  t?: (key: string) => string;
}

export const useRideStatus = ({ roomNumber, onStatusChange, onNotification, playNotificationSound, t }: Options) => {
  const tr = useCallback((k: string, fb: string) => (t ? t(k) : null) || fb, [t]);
  const [activeRide, setActiveRide] = useState<RideRequest | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [sharedRidesInfo, setSharedRidesInfo] = useState<{ totalGuests: number; sharedCount: number } | null>(null);
  const [previousStatus, setPreviousStatus] = useState<BuggyStatus | null>(null);

  const prevStatusRef = useRef<BuggyStatus | null>(null);
  const activeRideRef = useRef<RideRequest | undefined>(undefined);
  const sharedInfoRef = useRef<typeof sharedRidesInfo>(null);
  const isMountedRef = useRef(true);
  const timersRef = useRef<Set<NodeJS.Timeout>>(new Set());

  const checkStatus = useCallback(async () => {
    if (!isMountedRef.current) return;
    try {
      const ride = await getActiveRideForUser(roomNumber);
      if (!isMountedRef.current) return;

      // Detect ride completed while in ON_TRIP
      if (prevStatusRef.current === BuggyStatus.ON_TRIP && !ride && activeRideRef.current) {
        setActiveRide(undefined); prevStatusRef.current = null; activeRideRef.current = undefined; setPreviousStatus(null);
        onNotification?.(tr('notify_ride_completed', '🎊 Ride completed!'), 'success');
        playNotificationSound?.();
        setIsLoading(false); return;
      }

      if (ride) {
        const notif = getStatusChangeNotification(prevStatusRef.current, ride.status, t ?? ((k) => k));
        if (notif) { onNotification?.(notif.message, notif.type); playNotificationSound?.(); onStatusChange?.(prevStatusRef.current, ride.status); }

        // Check shared rides only when driver changes or info missing (before updating ref)
        const prevDriverId = activeRideRef.current?.driverId;
        const shouldCheck = [BuggyStatus.ASSIGNED, BuggyStatus.ARRIVING, BuggyStatus.ON_TRIP].includes(ride.status) &&
          ride.driverId && (!activeRideRef.current || prevDriverId !== ride.driverId || !sharedInfoRef.current);

        if (didRideChange(activeRideRef.current, ride)) {
          setPreviousStatus(ride.status); setActiveRide(ride);
        }
        prevStatusRef.current = ride.status; activeRideRef.current = ride;
        if (shouldCheck) {
          const info = await fetchSharedRidesInfo(ride);
          if (isMountedRef.current) { sharedInfoRef.current = info; setSharedRidesInfo(info); }
        } else if (!ride.driverId && sharedInfoRef.current) {
          sharedInfoRef.current = null; setSharedRidesInfo(null);
        }
      } else {
        prevStatusRef.current = null; activeRideRef.current = undefined; setPreviousStatus(null);
        setActiveRide(undefined);
        if (sharedInfoRef.current) { sharedInfoRef.current = null; setSharedRidesInfo(null); }
      }
      setIsLoading(false);
    } catch { if (isMountedRef.current) setIsLoading(false); }
  }, [roomNumber, onStatusChange, onNotification, playNotificationSound, t, tr]);

  useEffect(() => {
    isMountedRef.current = true;
    checkStatus();
    const schedule = () => {
      if (!isMountedRef.current) return;
      const interval = activeRideRef.current
        ? activeRideRef.current.status === BuggyStatus.SEARCHING ? 8000 : 5000
        : 15_000;
      const id = setTimeout(() => { timersRef.current.delete(id); if (isMountedRef.current) { checkStatus(); schedule(); } }, interval);
      timersRef.current.add(id);
    };
    schedule();
    return () => { isMountedRef.current = false; timersRef.current.forEach(clearTimeout); timersRef.current.clear(); };
  }, [checkStatus]);

  return { activeRide, isLoading, sharedRidesInfo, previousStatus, refresh: checkStatus };
};
