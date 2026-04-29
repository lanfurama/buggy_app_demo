import { useState, useEffect, useRef } from 'react';

export interface GuestPosition {
  lat: number;
  lng: number;
}

/**
 * Watches the guest's real-time GPS position via the browser Geolocation API.
 * Only active when `enabled` is true (i.e., ride is active).
 */
export const useGuestPosition = (enabled: boolean): GuestPosition | null => {
  const [position, setPosition] = useState<GuestPosition | null>(null);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || !navigator.geolocation) {
      setPosition(null);
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setPosition(null), // GPS denied or unavailable — silent fail
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [enabled]);

  return position;
};
