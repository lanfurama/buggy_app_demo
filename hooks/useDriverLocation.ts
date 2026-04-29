import { useState, useEffect, useRef, useCallback } from 'react';
import { BuggyStatus, RideRequest } from '../types';
import { getDriversWithLocations } from '../services/dataService';

export interface DriverLocation {
  lat: number;
  lng: number;
  updatedAt?: number;
}

/**
 * Polls the assigned driver's GPS coordinates every 5 seconds.
 * Only active when the ride is in ASSIGNED, ARRIVING, or ON_TRIP state.
 * Uses getDriversWithLocations (drivers only) instead of getUsers (all users)
 * to reduce bandwidth by ~90%.
 *
 * Stabilized: only updates state when lat/lng actually change, preventing
 * unnecessary re-renders of map components downstream.
 */
export const useDriverLocation = (activeRide: RideRequest | undefined): DriverLocation | null => {
  const [location, setLocation] = useState<DriverLocation | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevCoordsRef = useRef<string>('');

  const shouldTrack =
    !!activeRide?.driverId &&
    (activeRide.status === BuggyStatus.ASSIGNED ||
      activeRide.status === BuggyStatus.ARRIVING ||
      activeRide.status === BuggyStatus.ON_TRIP);

  const stableSetLocation = useCallback((lat: number, lng: number, updatedAt?: number) => {
    // Only trigger state update if coordinates actually changed
    const key = `${lat.toFixed(6)},${lng.toFixed(6)}`;
    if (key !== prevCoordsRef.current) {
      prevCoordsRef.current = key;
      setLocation({ lat, lng, updatedAt });
    }
  }, []);

  useEffect(() => {
    if (!shouldTrack || !activeRide?.driverId) {
      prevCoordsRef.current = '';
      setLocation(null);
      return;
    }

    const driverIdStr = String(activeRide.driverId);

    const fetchLocation = async () => {
      try {
        const drivers = await getDriversWithLocations();
        const driver = drivers.find(u => String(u.id ?? '') === driverIdStr);
        if (driver?.currentLat !== undefined && driver?.currentLng !== undefined) {
          stableSetLocation(driver.currentLat, driver.currentLng, driver.locationUpdatedAt);
        }
      } catch {
        // silent — don't break UI if location fetch fails
      }
    };

    fetchLocation();
    intervalRef.current = setInterval(fetchLocation, 5000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [activeRide?.driverId, shouldTrack, stableSetLocation]);

  return location;
};
