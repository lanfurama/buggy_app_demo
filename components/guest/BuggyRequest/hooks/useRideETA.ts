// Migrated from hooks/useRideETA.ts
// Recalculates ETA from driver GPS to pickup every 10 s while ASSIGNED/ARRIVING.
import { useEffect } from 'react';
import { BuggyStatus, RideRequest } from '../types';
import type { Location } from '../../../../types';
import { getDriversWithLocations } from '../services/rideQueryService';
import { updateRide } from '../../../../services/dataService';
import { calculateETAFromDriverToPickup, getDriverCoordinates } from '../../../../services/locationService';

export const useRideETA = (activeRide: RideRequest | undefined, locations: Location[]) => {
  useEffect(() => {
    const update = async () => {
      if (
        !activeRide ||
        !(activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING) ||
        !activeRide.driverId
      ) return;

      try {
        const drivers = await getDriversWithLocations();
        const driver = drivers.find((d) => d.id === activeRide.driverId);
        if (!driver) return;
        const coords = getDriverCoordinates(driver, locations);
        if (!coords) return;
        const eta = calculateETAFromDriverToPickup(coords.lat, coords.lng, activeRide.pickup, locations);
        if (eta !== null && eta !== activeRide.eta) {
          await updateRide({ id: activeRide.id, eta }).catch(() => {});
        }
      } catch { /* ETA is optional; silent fail */ }
    };

    const id = setInterval(update, 10_000);
    return () => clearInterval(id);
  }, [activeRide, locations]);
};
