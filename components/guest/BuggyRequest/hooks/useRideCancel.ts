// Migrated from hooks/useRideCancel.ts
import { useState, useCallback } from 'react';
import { BuggyStatus, RideRequest } from '../types';

const ARRIVING_WARNING_TIME = 5 * 60;
const MAX_WAIT_TIME = 10 * 60;
const MAX_ARRIVING_WAIT_TIME = 15 * 60;

export interface PendingConfirm {
  message: string;
  onConfirm: () => Promise<void>;
}

interface Options {
  activeRide: RideRequest | undefined;
  elapsedTime: number;
  arrivingElapsedTime: number;
  cancelRide: (rideId: string) => Promise<boolean>;
  cancelAllRides?: (roomNumber: string) => Promise<boolean>;
  roomActiveCount?: number;
  roomNumber?: string;
  onNotification: (message: string, type: 'success' | 'info' | 'warning') => void;
  t: (key: string) => string;
}

export const useRideCancel = ({
  activeRide, elapsedTime, arrivingElapsedTime,
  cancelRide, cancelAllRides, roomActiveCount, roomNumber,
  onNotification, t,
}: Options) => {
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);
  const dismissConfirm = useCallback(() => setPendingConfirm(null), []);

  const isSplit = (roomActiveCount ?? 0) > 1;

  const executeCancel = useCallback(async () => {
    if (!activeRide) return;
    setPendingConfirm(null);
    try {
      if (isSplit && cancelAllRides && roomNumber) {
        await cancelAllRides(roomNumber);
      } else {
        await cancelRide(activeRide.id);
      }
      onNotification(`✅ ${t('ride_cancelled_success')}`, 'success');
    } catch {
      onNotification(t('failed_to_cancel_ride'), 'warning');
    }
  }, [activeRide, cancelRide, cancelAllRides, isSplit, roomNumber, onNotification, t]);

  const handleCancel = useCallback(async () => {
    if (!activeRide) return;
    if (activeRide.status === BuggyStatus.ON_TRIP || activeRide.status === BuggyStatus.COMPLETED) {
      onNotification(t('cannot_cancel_picked_up'), 'warning'); return;
    }

    // Build confirm message — for split bookings mention the car count
    const count = roomActiveCount ?? 1;
    const splitMsg = isSplit
      ? t('split_confirm_cancel').replace('{count}', String(count))
      : null;

    if (activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING) {
      if (arrivingElapsedTime >= ARRIVING_WARNING_TIME) {
        const base = arrivingElapsedTime >= MAX_ARRIVING_WAIT_TIME
          ? t('driver_delayed_cancel')
          : t('confirm_cancel_ride');
        setPendingConfirm({ message: splitMsg ?? base, onConfirm: executeCancel });
      } else { onNotification(t('cannot_cancel_assigned'), 'warning'); }
      return;
    }
    if (activeRide.status === BuggyStatus.SEARCHING) {
      const base = elapsedTime >= MAX_WAIT_TIME ? t('waiting_long_cancel') : t('confirm_cancel_ride');
      setPendingConfirm({ message: splitMsg ?? base, onConfirm: executeCancel });
    }
  }, [activeRide, elapsedTime, arrivingElapsedTime, isSplit, roomActiveCount, executeCancel, onNotification, t]);

  const canCancel =
    !!activeRide &&
    (activeRide.status === BuggyStatus.SEARCHING ||
      ((activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING) &&
        arrivingElapsedTime >= ARRIVING_WARNING_TIME));

  return { handleCancel, canCancel, pendingConfirm, dismissConfirm };
};
