import { useState, useCallback, useRef } from 'react';
import { User, RideRequest } from '../types';
import { requestRide, cancelRide, getActiveRideForUser } from '../services/dataService';

interface UseRideBookingOptions {
  user: User;
  onRideCreated?: (ride: RideRequest) => void;
  onRideCancelled?: () => void;
}

interface UseRideBookingResult {
  isBooking: boolean;
  bookRide: (pickup: string, destination: string, guestCount: number, notes?: string, allowSplit?: boolean) => Promise<RideRequest | null>;
  cancelRide: (rideId: string) => Promise<boolean>;
}

export const useRideBooking = ({
  user,
  onRideCreated,
  onRideCancelled
}: UseRideBookingOptions): UseRideBookingResult => {
  const [isBooking, setIsBooking] = useState(false);
  const requestInProgressRef = useRef<AbortController | null>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const bookRide = useCallback(async (
    pickup: string,
    destination: string,
    guestCount: number,
    notes?: string,
    allowSplit?: boolean
  ): Promise<RideRequest | null> => {
    // Cancel any existing request
    if (requestInProgressRef.current) {
      requestInProgressRef.current.abort();
      requestInProgressRef.current = null;
    }

    // Clear existing debounce
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
      debounceTimeoutRef.current = null;
    }

    if (isBooking) return null;

    setIsBooking(true);
    const abortController = new AbortController();
    requestInProgressRef.current = abortController;

    try {
      // Add small debounce to prevent rapid clicking
      await new Promise((resolve, reject) => {
        debounceTimeoutRef.current = setTimeout(() => {
          if (abortController.signal.aborted) {
            reject(new Error('Request was cancelled'));
          } else {
            resolve(undefined);
          }
        }, 300);
      });

      const newRide = await requestRide(
        user.lastName,
        user.roomNumber,
        pickup,
        destination,
        guestCount || 1,
        notes,
        allowSplit,
      );
      
      if (abortController.signal.aborted) {
        throw new Error('Request was cancelled');
      }
      
      const updatedRide = await getActiveRideForUser(user.roomNumber);
      const finalRide = updatedRide || newRide;
      onRideCreated?.(finalRide);
      
      return finalRide;
    } catch (error) {
      if (error instanceof Error && error.message === 'Request was cancelled') {
        return null;
      }
      console.error('Failed to request ride:', error);
      throw error;
    } finally {
      requestInProgressRef.current = null;
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
        debounceTimeoutRef.current = null;
      }
      setTimeout(() => {
        setIsBooking(false);
      }, 1000);
    }
  }, [user, isBooking, onRideCreated]);

  const cancelRideRequest = useCallback(async (rideId: string): Promise<boolean> => {
    try {
      await cancelRide(rideId);
      const updatedRide = await getActiveRideForUser(user.roomNumber);
      onRideCancelled?.();
      return !updatedRide;
    } catch (error) {
      console.error('Failed to cancel ride:', error);
      throw error;
    }
  }, [user, onRideCancelled]);

  return {
    isBooking,
    bookRide,
    cancelRide: cancelRideRequest
  };
};
