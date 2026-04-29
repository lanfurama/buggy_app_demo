import { useMemo } from 'react';
import { useDriverIdentity } from './useDriverIdentity';
import { useDriverLocations } from './useDriverLocations';
import { useDriverGps, GpsStatus } from './useDriverGps';
import { useDriverSchedule } from './useDriverSchedule';
import { useDriverOnlineInit } from './useDriverOnlineInit';
import { useDriverTimeTick } from './useDriverTimeTick';

export type { GpsStatus };

interface DriverInfo {
  name: string;
  rating: number;
  location: string;
  gpsStatus: GpsStatus;
}

/**
 * Orchestrator that composes all driver-side data hooks. Kept as the single
 * entry point for `DriverPortal` so consumers don't need to know about the
 * underlying split — and so we can rearrange the pieces freely.
 *
 * Each concern lives in its own hook now:
 *   - useDriverIdentity   → name, rating, currentDriverId(s), refresh
 *   - useDriverLocations  → resort locations (loaded once)
 *   - useDriverGps        → live GPS, gpsStatus, retryGps
 *   - useDriverSchedule   → upcoming driver schedule polling
 *   - useDriverOnlineInit → one-shot "online for 10h" on first mount
 *   - useDriverTimeTick   → adaptive currentTime ticker
 */
export const useDriverData = () => {
  const { identity, refresh: refreshDriverInfo, currentDriverId, currentDriverActualId } =
    useDriverIdentity();
  const locations = useDriverLocations();
  const { location, gpsStatus, retryGps, driverCoords } = useDriverGps(locations);
  const schedules = useDriverSchedule();
  const currentTime = useDriverTimeTick();
  useDriverOnlineInit();

  // Combined view kept stable by referencing the inner pieces.
  const driverInfo: DriverInfo = useMemo(
    () => ({ name: identity.name, rating: identity.rating, location, gpsStatus }),
    [identity.name, identity.rating, location, gpsStatus]
  );

  return {
    driverInfo,
    refreshDriverInfo,
    retryGps,
    locations,
    schedules,
    currentTime,
    currentDriverId,
    currentDriverActualId,
    driverCoords,
  };
};
