import { useEffect, useRef, useCallback } from 'react';

interface AdaptivePollingOptions {
    activeInterval?: number; // Interval when user is active (default: 5000ms)
    idleInterval?: number;   // Interval when user is idle (default: 30000ms)
    backgroundInterval?: number; // Interval when tab is hidden (default: 60000ms)
    idleTimeout?: number;    // Time to wait before considering user idle (default: 60000ms)
    enabled?: boolean;       // Whether polling is enabled (default: true)
}

export const useAdaptivePolling = (
    callback: () => void,
    options: AdaptivePollingOptions = {}
) => {
    const {
        activeInterval = 5000,
        idleInterval = 30000,
        backgroundInterval = 60000,
        idleTimeout = 60000,
        enabled = true,
    } = options;

    const callbackRef = useRef(callback);
    const isIdleRef = useRef(false);
    const isBackgroundRef = useRef(document.hidden);
    const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        callbackRef.current = callback;
    }, [callback]);

    const getInterval = useCallback(() => {
        if (isBackgroundRef.current) return backgroundInterval;
        if (isIdleRef.current) return idleInterval;
        return activeInterval;
    }, [activeInterval, idleInterval, backgroundInterval]);

    const restartInterval = useCallback(() => {
        if (intervalRef.current) clearInterval(intervalRef.current);
        const ms = getInterval();
        intervalRef.current = setInterval(() => {
            callbackRef.current();
        }, ms);
    }, [getInterval]);

    // Handle visibility change — ref-based, no re-render
    useEffect(() => {
        if (!enabled) return;

        const handleVisibilityChange = () => {
            const wasBackground = isBackgroundRef.current;
            isBackgroundRef.current = document.hidden;
            // Tab / app trở lại foreground: fetch ngay (tránh chờ tới lần tick tiếp theo;
            // khi nền interval có thể 1–2 phút) và coi như active để dùng activeInterval.
            if (wasBackground && !document.hidden) {
                isIdleRef.current = false;
                callbackRef.current();
            }
            restartInterval();
        };

        const handlePageShow = (e: PageTransitionEvent) => {
            // Mobile Safari bfcache: trang restore không luôn fire visibilitychange đúng lúc
            if (e.persisted) {
                isBackgroundRef.current = false;
                isIdleRef.current = false;
                callbackRef.current();
                restartInterval();
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('pageshow', handlePageShow);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('pageshow', handlePageShow);
        };
    }, [enabled, restartInterval]);

    // Handle idle detection — ref-based, no re-render
    useEffect(() => {
        if (!enabled) return;

        const resetIdleTimer = () => {
            if (isIdleRef.current) {
                isIdleRef.current = false;
                restartInterval();
            }

            if (idleTimerRef.current) clearTimeout(idleTimerRef.current);

            idleTimerRef.current = setTimeout(() => {
                isIdleRef.current = true;
                restartInterval();
            }, idleTimeout);
        };

        resetIdleTimer();

        const events = ['mousedown', 'keypress', 'scroll', 'touchstart'];
        events.forEach(event => document.addEventListener(event, resetIdleTimer, { passive: true }));

        return () => {
            if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
            events.forEach(event => document.removeEventListener(event, resetIdleTimer));
        };
    }, [idleTimeout, enabled, restartInterval]);

    // Start polling
    useEffect(() => {
        if (!enabled) return;

        callbackRef.current();
        restartInterval();

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [enabled, restartInterval]);

    return { isIdle: isIdleRef, isBackground: isBackgroundRef };
};
