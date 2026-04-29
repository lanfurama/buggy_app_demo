// Pure helpers extracted from useRideStatus.ts to keep that file ≤100 lines.
import { BuggyStatus, RideRequest } from '../types';
import { getSharedRidesInfo as getSharedRidesInfoApi } from '../services/rideQueryService';

type NotifType = 'success' | 'info' | 'warning';

/** Return notification text+type when a ride transitions between statuses, or null if no notification needed. */
export const getStatusChangeNotification = (
  prev: BuggyStatus | null,
  next: BuggyStatus,
  t: (k: string) => string,
): { message: string; type: NotifType } | null => {
  const tr = (k: string, fb: string) => t(k) || fb;
  if (!prev || prev === next) return null;
  if (prev === BuggyStatus.SEARCHING && next === BuggyStatus.ASSIGNED)
    return { message: tr('notify_driver_accepted', '🎉 Driver accepted your ride!'), type: 'success' };
  if (prev === BuggyStatus.ASSIGNED && next === BuggyStatus.ARRIVING)
    return { message: tr('notify_driver_arriving', '🚗 Driver is arriving!'), type: 'info' };
  if (prev === BuggyStatus.ARRIVING && next === BuggyStatus.ON_TRIP)
    return { message: tr('notify_picked_up', "✅ You've been picked up!"), type: 'success' };
  if (prev === BuggyStatus.ON_TRIP && next === BuggyStatus.COMPLETED)
    return { message: tr('notify_ride_completed', '🎊 Ride completed!'), type: 'success' };
  return null;
};

/** Return true when ride data has actually changed (prevents redundant re-renders). */
export const didRideChange = (prev: RideRequest | undefined, next: RideRequest | undefined): boolean => {
  if (!prev) return true;
  return (
    prev.id !== next?.id ||
    prev.status !== next?.status ||
    prev.driverId !== next?.driverId ||
    prev.eta !== next?.eta ||
    prev.vehicleNumber !== next?.vehicleNumber ||
    prev.guestCount !== next?.guestCount ||
    prev.pickup !== next?.pickup ||
    prev.destination !== next?.destination ||
    prev.mergedProgress !== next?.mergedProgress
  );
};

/** Fetch count of rides sharing the same driver (for "shared ride" badge). */
export const fetchSharedRidesInfo = async (
  ride: RideRequest,
): Promise<{ totalGuests: number; sharedCount: number } | null> => {
  if (!ride.driverId) return null;
  try {
    const info = await getSharedRidesInfoApi(ride.driverId, ride.id);
    if (!info || info.sharedCount === 0) return null;
    // Add current ride's guests to the total
    return { totalGuests: info.totalGuests + (ride.guestCount || 1), sharedCount: info.sharedCount };
  } catch {
    return null;
  }
};
