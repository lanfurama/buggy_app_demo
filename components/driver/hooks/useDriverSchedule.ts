import { useEffect, useState } from 'react';
import { getDriverSchedules, DriverSchedule } from '../../../services/dataService';
import { getDriverId } from '../utils/driverSession';

const FOREGROUND_POLL_MS = 10 * 60 * 1000; // 10 min
const BACKGROUND_POLL_MS = 15 * 60 * 1000; // 15 min
const SCHEDULE_LOOKAHEAD_DAYS = 7;

/**
 * Polls the driver's upcoming (today → +7d) schedule with battery-aware
 * intervals — slow polling when the app is backgrounded.
 */
export const useDriverSchedule = () => {
  const [schedules, setSchedules] = useState<DriverSchedule[]>([]);

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    let isMounted = true;

    const loadSchedules = async () => {
      if (!isMounted) return;
      const driverId = getDriverId();
      if (!driverId) return;

      try {
        const today = new Date();
        const horizon = new Date(today);
        horizon.setDate(today.getDate() + SCHEDULE_LOOKAHEAD_DAYS);

        const allSchedules = await getDriverSchedules(driverId);
        if (!isMounted) return;

        const upcoming = allSchedules.filter((s) => {
          const date = new Date(s.date);
          return date >= today && date <= horizon;
        });
        setSchedules(upcoming);
      } catch (error) {
        if (process.env.NODE_ENV !== 'production') {
          console.error('Failed to load driver schedules:', error);
        }
      }
    };

    const setupPolling = () => {
      if (interval) clearInterval(interval);
      interval = setInterval(
        loadSchedules,
        document.hidden ? BACKGROUND_POLL_MS : FOREGROUND_POLL_MS
      );
    };

    loadSchedules();
    setupPolling();
    const onVisibilityChange = () => setupPolling();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      isMounted = false;
      if (interval) clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return schedules;
};
