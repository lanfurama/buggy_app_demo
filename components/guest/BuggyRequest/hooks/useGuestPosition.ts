// Migrated from hooks/useGuestPosition.ts
import { useState, useEffect, useRef } from 'react';

export interface GuestPosition { lat: number; lng: number; }

/** Watches the guest's real-time GPS via browser Geolocation API. Only active when enabled=true. */
export const useGuestPosition = (enabled: boolean): GuestPosition | null => {
  const [position, setPosition] = useState<GuestPosition | null>(null);
  const watchIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || !navigator.geolocation) { setPosition(null); return; }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => setPosition({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setPosition(null),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 },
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
