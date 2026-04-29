import { useCallback, useEffect, useMemo, useState } from 'react';
import { getDriverUser } from '../utils/driverSession';

export interface DriverIdentity {
  name: string;
  rating: number;
}

/**
 * Owns the driver's display identity (name, rating) plus the two id forms
 * the rest of the app needs (room-number-based and pure-id).
 *
 * `refresh()` re-reads localStorage — call after login or profile-edit so
 * downstream `useMemo` recomputations pick up the new value.
 */
export const useDriverIdentity = () => {
  const [identity, setIdentity] = useState<DriverIdentity>({ name: 'driver', rating: 5 });

  const refresh = useCallback(() => {
    const user = getDriverUser();
    if (!user) return;
    setIdentity({
      name: user.lastName ? `Mr. ${user.lastName}` : 'driver',
      rating: 5,
    });
  }, []);

  // Initial load on mount
  useEffect(() => {
    refresh();
  }, [refresh]);

  // Recompute IDs whenever the display name changes (login / profile update);
  // getDriverUser() reads localStorage and is cheap.
  const currentDriverId = useMemo((): string | null => {
    const user = getDriverUser();
    if (!user) return null;
    return user.roomNumber || (user.id != null ? String(user.id) : null);
  }, [identity.name]);

  const currentDriverActualId = useMemo((): string | null => {
    const user = getDriverUser();
    if (!user?.id) return null;
    return String(user.id);
  }, [identity.name]);

  return { identity, refresh, currentDriverId, currentDriverActualId };
};
