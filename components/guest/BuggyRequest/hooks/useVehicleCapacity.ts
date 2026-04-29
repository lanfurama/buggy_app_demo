import { useState, useEffect } from 'react';
import { apiClient } from '../../../../services/apiClient';

const DEFAULT_CAPACITY = 6;

/** Fetches average capacity of available vehicles from the server. */
export function useVehicleCapacity() {
  const [maxGuestsPerVehicle, setMaxGuestsPerVehicle] = useState(DEFAULT_CAPACITY);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .get<{ success: boolean; avgCapacity: number }>('/vehicles/average-capacity')
      .then((res) => {
        if (!cancelled && res?.success && res.avgCapacity > 0) {
          setMaxGuestsPerVehicle(res.avgCapacity);
        }
      })
      .catch(() => {
        // keep default on error
      });
    return () => { cancelled = true; };
  }, []);

  return maxGuestsPerVehicle;
}
