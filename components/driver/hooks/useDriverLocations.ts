import { useEffect, useState } from 'react';
import { getLocations } from '../../../services/dataService';
import { Location } from '../../../types';

/**
 * Loads the resort's known locations once on mount.
 * Used by `useDriverGps` for nearest-location resolution and by the map UI.
 */
export const useDriverLocations = () => {
  const [locations, setLocations] = useState<Location[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const locs = await getLocations();
        if (mounted) setLocations(locs);
      } catch (error) {
        if (process.env.NODE_ENV !== 'production') {
          console.error('Failed to load locations:', error);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  return locations;
};
