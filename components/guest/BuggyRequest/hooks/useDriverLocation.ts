// Migrated from hooks/useDriverLocation.ts
// Polls assigned driver's GPS every 5 s during ASSIGNED / ARRIVING / ON_TRIP.
// Stabilized: only updates state when lat/lng actually change to prevent
// unnecessary re-renders of map components downstream.
import { useState, useEffect, useRef, useCallback } from 'react';
import { BuggyStatus, RideRequest } from '../types';
import { getDriversWithLocations } from '../services/rideQueryService';

export interface DriverLocation { lat: number; lng: number; updatedAt?: number; }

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

    const id = String(activeRide.driverId);
    const fetchLoc = async () => {
      try {
        const drivers = await getDriversWithLocations();
        const driver = drivers.find((u) => String(u.id ?? '') === id);
        if (driver?.currentLat !== undefined && driver?.currentLng !== undefined) {
          stableSetLocation(driver.currentLat, driver.currentLng, driver.locationUpdatedAt);
        }
      } catch { /* silent */ }
    };

    fetchLoc();
    intervalRef.current = setInterval(fetchLoc, 5000);
    return () => { if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; } };
  }, [activeRide?.driverId, shouldTrack, stableSetLocation]);

  return location;
};
