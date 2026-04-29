import { useEffect } from 'react';
import { setDriverOnlineFor10Hours } from '../../../services/dataService';
import { getDriverUser } from '../utils/driverSession';

const SESSION_FLAG = 'driver_online_set';

/**
 * On the first render of a session, mark the driver online for 10 hours.
 * Guarded by sessionStorage so refreshing the tab doesn't re-trigger the call.
 */
export const useDriverOnlineInit = (): void => {
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_FLAG)) return;

    const user = getDriverUser();
    if (!user?.id) return;

    (async () => {
      try {
        await setDriverOnlineFor10Hours(String(user.id));
        sessionStorage.setItem(SESSION_FLAG, 'true');
      } catch (e) {
        if (process.env.NODE_ENV !== 'production') {
          console.error('Failed to set driver online for 10 hours:', e);
        }
        // Do NOT set SESSION_FLAG — let it retry on next refresh
      }
    })();
  }, []);
};
