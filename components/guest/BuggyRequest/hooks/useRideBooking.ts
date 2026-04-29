// Migrated from hooks/useRideBooking.ts
import { useState, useCallback, useRef } from 'react';
import type { RideRequest } from '../types';
import type { User } from '../../../../types';
import { requestRide, cancelRide as cancelRideById, cancelAllRidesForRoom } from '../services/rideRequestService';
import { getActiveRideForUser } from '../services/rideQueryService';

interface Options {
  user: User;
  onRideCreated?: (ride: RideRequest) => void;
  onRideCancelled?: () => void;
}

export const useRideBooking = ({ user, onRideCreated, onRideCancelled }: Options) => {
  const [isBooking, setIsBooking] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const bookRide = useCallback(async (
    pickup: string, destination: string, guestCount: number,
    notes?: string, allowSplit?: boolean,
  ): Promise<RideRequest | null> => {
    abortRef.current?.abort();
    if (debounceRef.current) { clearTimeout(debounceRef.current); debounceRef.current = null; }
    if (isBooking && !allowSplit) throw new Error('Booking in progress');

    setIsBooking(true);
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      await new Promise<void>((resolve, reject) => {
        debounceRef.current = setTimeout(
          () => ctrl.signal.aborted ? reject(new Error('cancelled')) : resolve(),
          300,
        );
      });

      const newRide = await requestRide(user.lastName, user.roomNumber, pickup, destination, guestCount || 1, notes, allowSplit);
      if (ctrl.signal.aborted) throw new Error('cancelled');

      const updated = await getActiveRideForUser(user.roomNumber);
      const final = updated || newRide;
      onRideCreated?.(final);
      return final;
    } catch (err) {
      if (err instanceof Error && err.message === 'cancelled') return null;
      throw err;
    } finally {
      abortRef.current = null;
      if (debounceRef.current) { clearTimeout(debounceRef.current); debounceRef.current = null; }
      setIsBooking(false);
    }
  }, [user, isBooking, onRideCreated]);

  const cancelRideRequest = useCallback(async (rideId: string): Promise<boolean> => {
    try {
      await cancelRideById(rideId);
      onRideCancelled?.();
      return true;
    } catch (err) { console.error('Failed to cancel ride:', err); throw err; }
  }, [onRideCancelled]);

  const cancelAllRides = useCallback(async (roomNumber: string): Promise<boolean> => {
    try {
      await cancelAllRidesForRoom(roomNumber);
      onRideCancelled?.();
      return true;
    } catch (err) { console.error('Failed to cancel all rides:', err); throw err; }
  }, [onRideCancelled]);

  return { isBooking, bookRide, cancelRide: cancelRideRequest, cancelAllRides };
};
