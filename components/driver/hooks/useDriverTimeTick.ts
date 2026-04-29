import { useEffect, useState } from 'react';

const FOREGROUND_TICK_MS = 30000;
const BACKGROUND_TICK_MS = 60000;

/**
 * Heartbeat clock that drives "elapsed since" UI counters in driver views.
 * Adapts to background/foreground to reduce battery use.
 */
export const useDriverTimeTick = (): number => {
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    let isActive = true;

    const tick = () => {
      if (isActive) setCurrentTime(Date.now());
    };

    const setupInterval = () => {
      if (interval) clearInterval(interval);
      interval = setInterval(tick, document.hidden ? BACKGROUND_TICK_MS : FOREGROUND_TICK_MS);
    };

    setupInterval();
    const onVisibilityChange = () => setupInterval();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      isActive = false;
      if (interval) clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return currentTime;
};
