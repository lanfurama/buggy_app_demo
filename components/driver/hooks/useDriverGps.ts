import { useCallback, useEffect, useRef, useState } from 'react';
import { useGPSDebouncing } from '../../../hooks/useGPSDebouncing';
import { Location } from '../../../types';
import { updateDriverLocation } from '../../../services/dataService';
import { calculateDistance } from '../../../services/locationService';
import { getDriverId } from '../utils/driverSession';

export interface GpsStatus {
  accuracy: number | null;
  isStale: boolean;
  isDenied: boolean;
  isUnavailable: boolean;
}

const STALE_AFTER_MS = 30000;
const RETRY_AFTER_TIMEOUT_MS = 3000;

/**
 * Owns the driver's geolocation: starts a `watchPosition`, debounces with EMA
 * smoothing, resolves the nearest known location's name, persists fixes to the
 * server, and adapts watch options when the app moves to background to save
 * battery.
 *
 * Returns the current `location` label, `gpsStatus`, and a `retryGps()` for
 * the UI to call after the user re-grants permission.
 */
export const useDriverGps = (locations: Location[]) => {
  const [location, setLocation] = useState<string>('…');
  const [driverCoords, setDriverCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>({
    accuracy: null,
    isStale: false,
    isDenied: false,
    isUnavailable: false,
  });

  const locationsRef = useRef<Location[]>([]);
  const watchIdRef = useRef<number | null>(null);
  const staleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const retryTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Keep ref in sync so watch callbacks can read latest locations without
  // resubscribing the watch on every locations update.
  useEffect(() => {
    locationsRef.current = locations;
  }, [locations]);

  const findNearestName = useCallback((lat: number, lng: number): string => {
    const locs = locationsRef.current.filter((l) => l.lat && l.lng);
    if (locs.length === 0) return '--';
    let nearest = locs[0];
    let minDist = calculateDistance(lat, lng, nearest.lat, nearest.lng);
    for (const loc of locs.slice(1)) {
      const d = calculateDistance(lat, lng, loc.lat, loc.lng);
      if (d < minDist) {
        minDist = d;
        nearest = loc;
      }
    }
    return `Near ${nearest.name}`;
  }, []);

  const handleLocationUpdate = useCallback(
    async (position: { latitude: number; longitude: number; accuracy?: number }) => {
      const { latitude, longitude, accuracy } = position;

      // Reset stale timer on every good fix
      if (staleTimerRef.current) clearTimeout(staleTimerRef.current);
      staleTimerRef.current = setTimeout(() => {
        setGpsStatus((prev) => ({ ...prev, isStale: true }));
      }, STALE_AFTER_MS);

      setLocation(findNearestName(latitude, longitude));
      setDriverCoords({ lat: latitude, lng: longitude });
      setGpsStatus({ accuracy: accuracy ?? null, isStale: false, isDenied: false, isUnavailable: false });

      const userId = getDriverId();
      if (!userId) return;
      try {
        await updateDriverLocation(userId, latitude, longitude);
      } catch (error) {
        if (process.env.NODE_ENV !== 'production') {
          console.warn('[GPS] Failed to update driver location:', error);
        }
      }
    },
    [findNearestName]
  );

  const gpsDebouncer = useGPSDebouncing(handleLocationUpdate, {
    minDistance: 3, // 3m for resort environment - more responsive
    maxAge: 5000, // Force update every 5s for near-realtime
    minAccuracy: 30, // Reject positions with >30m accuracy
    smoothingFactor: 0.6, // EMA smoothing to reduce 5-15m GPS noise
    debugMode: process.env.NODE_ENV === 'development',
  });
  const gpsDebouncerRef = useRef(gpsDebouncer);
  gpsDebouncerRef.current = gpsDebouncer;

  // GPS watch — start once locations are available
  useEffect(() => {
    if (locations.length === 0) return;
    if (!navigator.geolocation) {
      setLocation('--');
      return;
    }

    const FOREGROUND_OPTS: PositionOptions = {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 2000,
    };
    let activeOpts = FOREGROUND_OPTS;

    const handlePosition = (pos: GeolocationPosition) => {
      gpsDebouncerRef.current.processGeolocationUpdate(pos);
    };

    // Mutual reference: handleGPSError calls startWatch on TIMEOUT,
    // startWatch passes handleGPSError to watchPosition. Both are only
    // *called* after full initialization — safe at runtime.
    let startWatch: () => void;

    const handleGPSError = (error: GeolocationPositionError) => {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[GPS] Watch error:', error.message);
      }
      switch (error.code) {
        case error.PERMISSION_DENIED:
          setLocation('Location unavailable');
          setGpsStatus((prev) => ({ ...prev, isDenied: true, isUnavailable: true }));
          break;
        case error.POSITION_UNAVAILABLE:
          setGpsStatus((prev) => ({ ...prev, isUnavailable: true }));
          if (staleTimerRef.current) clearTimeout(staleTimerRef.current);
          staleTimerRef.current = setTimeout(() => {
            setGpsStatus((prev) => ({ ...prev, isStale: true }));
          }, STALE_AFTER_MS);
          break;
        case error.TIMEOUT:
          if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
          }
          if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
          retryTimerRef.current = setTimeout(() => startWatch(), RETRY_AFTER_TIMEOUT_MS);
          break;
      }
    };

    startWatch = () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      watchIdRef.current = navigator.geolocation.watchPosition(
        handlePosition,
        handleGPSError,
        activeOpts
      );
    };

    // Adaptive battery: relax accuracy/timeout in background
    const handleVisibility = () => {
      activeOpts = document.hidden
        ? { ...FOREGROUND_OPTS, maximumAge: 10000, timeout: 15000 }
        : FOREGROUND_OPTS;
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      startWatch();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Immediate fix
    navigator.geolocation.getCurrentPosition(
      handlePosition,
      (error) => {
        if (process.env.NODE_ENV !== 'production') {
          console.warn('[GPS] Initial position failed:', error);
        }
        setLocation('--');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );

    startWatch();

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [locations]);

  // Cleanup debouncer + stale timer on unmount
  useEffect(() => {
    return () => {
      gpsDebouncerRef.current?.cleanup();
      if (staleTimerRef.current) clearTimeout(staleTimerRef.current);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const retryGps = useCallback(() => {
    if (!navigator.geolocation) return;
    setLocation('…');
    setGpsStatus({ accuracy: null, isStale: false, isDenied: false, isUnavailable: false });
    navigator.geolocation.getCurrentPosition(
      (pos) => gpsDebouncerRef.current.processGeolocationUpdate(pos),
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setLocation('Location unavailable');
          setGpsStatus((prev) => ({ ...prev, isDenied: true, isUnavailable: true }));
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  return { location, gpsStatus, retryGps, driverCoords };
};
