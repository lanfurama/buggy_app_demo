// Migrated from hooks/useBuggyLocation.ts
// Geometry math extracted to locationGeometry.ts to stay ≤100 lines.
import { useState, useEffect, useRef } from 'react';
import type { Location } from '../../../../types';
import { findNearestLocation } from './locationGeometry';

interface UseBuggyLocationResult {
  isDetecting: boolean;
  detectedLocation: Location | null;
  error: GeolocationPositionError | null;
}

export const useBuggyLocation = (
  locations: Location[],
  enabled = true,
): UseBuggyLocationResult => {
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectedLocation, setDetectedLocation] = useState<Location | null>(null);
  const [error, setError] = useState<GeolocationPositionError | null>(null);
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!enabled || locations.length === 0 || attemptedRef.current) return;

    attemptedRef.current = true;
    setIsDetecting(true);
    setError(null);

    if (!navigator.geolocation) { setIsDetecting(false); return; }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nearest = findNearestLocation(pos.coords.latitude, pos.coords.longitude, locations);
        setDetectedLocation(nearest);
        setIsDetecting(false);
      },
      (err) => {
        if (process.env.NODE_ENV !== 'production') console.warn('Geolocation error:', err);
        setError(err);
        setIsDetecting(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    );
  }, [enabled, locations]);

  return { isDetecting, detectedLocation, error };
};
