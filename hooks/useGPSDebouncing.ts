import { useRef, useCallback } from 'react';

interface GPSPosition {
    latitude: number;
    longitude: number;
    accuracy?: number;
    timestamp: number;
}

interface GPSDebounceOptions {
    minDistance: number; // Minimum distance in meters to trigger update
    maxAge: number; // Maximum age in ms before forcing update
    minAccuracy: number; // Minimum accuracy in meters to accept position
    smoothingFactor: number; // EMA smoothing factor (0-1), higher = more responsive
    debugMode?: boolean;
}

const DEFAULT_OPTIONS: GPSDebounceOptions = {
    minDistance: 10, // 10 meters minimum movement
    maxAge: 60000, // 1 minute max age
    minAccuracy: 50, // 50 meters max accuracy
    smoothingFactor: 0.6, // Balance between responsiveness and smoothness
    debugMode: false,
};

/**
 * Hook for intelligent GPS position debouncing
 * Reduces unnecessary location updates while maintaining accuracy
 * Perfect for buggy resort environment where drivers move frequently
 */
export const useGPSDebouncing = (
    onLocationUpdate: (position: GPSPosition) => Promise<void> | void,
    options: Partial<GPSDebounceOptions> = {}
) => {
    const config = { ...DEFAULT_OPTIONS, ...options };
    const lastPositionRef = useRef<GPSPosition | null>(null);
    const updateInProgressRef = useRef(false);
    const queuedUpdateRef = useRef<NodeJS.Timeout | null>(null);
    const consecutiveSkipsRef = useRef(0);
    const lastGoodPositionRef = useRef<GPSPosition | null>(null);
    const smoothedPositionRef = useRef<{ latitude: number; longitude: number } | null>(null);
    const movingRef = useRef(false); // Track if driver is moving for adaptive mode

    // Calculate distance between two GPS coordinates (Haversine formula)
    const calculateDistance = useCallback((pos1: GPSPosition, pos2: GPSPosition): number => {
        const R = 6371e3; // Earth's radius in meters
        const φ1 = pos1.latitude * Math.PI / 180;
        const φ2 = pos2.latitude * Math.PI / 180;
        const Δφ = (pos2.latitude - pos1.latitude) * Math.PI / 180;
        const Δλ = (pos2.longitude - pos1.longitude) * Math.PI / 180;

        const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                  Math.cos(φ1) * Math.cos(φ2) *
                  Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return R * c;
    }, []);

    // Check if position update should be processed
    const shouldUpdate = useCallback((newPosition: GPSPosition): {
        should: boolean;
        reason: string;
    } => {
        const lastPosition = lastPositionRef.current;

        // Always update if this is the first position
        if (!lastPosition) {
            return { should: true, reason: 'first_position' };
        }

        // Check accuracy - reject if too inaccurate
        if (newPosition.accuracy && newPosition.accuracy > config.minAccuracy) {
            return { should: false, reason: 'poor_accuracy' };
        }

        // Force update if too much time has passed
        const timeDiff = newPosition.timestamp - lastPosition.timestamp;
        if (timeDiff > config.maxAge) {
            return { should: true, reason: 'max_age_exceeded' };
        }

        // Calculate distance moved
        const distanceMoved = calculateDistance(lastPosition, newPosition);

        // Update if moved significant distance
        if (distanceMoved >= config.minDistance) {
            consecutiveSkipsRef.current = 0;
            return { should: true, reason: 'significant_movement' };
        }

        // Force update after too many consecutive skips (anti-stuck mechanism)
        consecutiveSkipsRef.current++;
        if (consecutiveSkipsRef.current >= 10) {
            consecutiveSkipsRef.current = 0;
            return { should: true, reason: 'anti_stuck' };
        }

        return { should: false, reason: 'insufficient_movement' };
    }, [config.minDistance, config.maxAge, config.minAccuracy, calculateDistance]);

    // Accuracy-weighted EMA smoothing to reduce GPS noise (typically 5-15m)
    const smoothPosition = useCallback((position: GPSPosition): GPSPosition => {
        const prev = smoothedPositionRef.current;
        if (!prev) {
            smoothedPositionRef.current = { latitude: position.latitude, longitude: position.longitude };
            return position;
        }

        // Weight factor: better accuracy = trust new position more
        // accuracy 5m → factor ~0.8, accuracy 25m → factor ~0.4
        const accuracyWeight = position.accuracy
            ? Math.max(0.3, Math.min(0.85, 1 - (position.accuracy / 50)))
            : config.smoothingFactor;

        // When moving, be more responsive (less smoothing)
        const factor = movingRef.current
            ? Math.min(accuracyWeight + 0.15, 0.9)
            : accuracyWeight;

        const smoothedLat = prev.latitude + factor * (position.latitude - prev.latitude);
        const smoothedLng = prev.longitude + factor * (position.longitude - prev.longitude);

        smoothedPositionRef.current = { latitude: smoothedLat, longitude: smoothedLng };

        return {
            ...position,
            latitude: smoothedLat,
            longitude: smoothedLng,
        };
    }, [config.smoothingFactor]);

    // Process location update with debouncing
    const debouncedUpdate = useCallback(async (position: GPSPosition) => {
        if (updateInProgressRef.current) {
            // Update already in progress, queue this one
            if (queuedUpdateRef.current) {
                clearTimeout(queuedUpdateRef.current);
            }

            queuedUpdateRef.current = setTimeout(() => {
                debouncedUpdate(position);
            }, 500); // Retry in 500ms (reduced from 1s for faster updates)
            return;
        }

        const updateCheck = shouldUpdate(position);
        
        if (config.debugMode) {
            console.log(`[GPS Debounce] ${updateCheck.should ? 'UPDATING' : 'SKIPPING'}: ${updateCheck.reason}`, {
                position,
                lastPosition: lastPositionRef.current,
                accuracy: position.accuracy,
                consecutiveSkips: consecutiveSkipsRef.current,
            });
        }

        if (!updateCheck.should) {
            return;
        }

        updateInProgressRef.current = true;

        try {
            await onLocationUpdate(position);
            lastPositionRef.current = position;
            
            if (config.debugMode) {
                console.log('[GPS Debounce] Update successful');
            }
        } catch (error) {
            if (config.debugMode) {
                console.error('[GPS Debounce] Update failed:', error);
            }
            // Don't update lastPositionRef on error to allow retry
        } finally {
            updateInProgressRef.current = false;
            
            // Process queued update if any
            if (queuedUpdateRef.current) {
                const queuedTimeout = queuedUpdateRef.current;
                queuedUpdateRef.current = null;
                clearTimeout(queuedTimeout);
                // Don't immediately retry, let the queue timeout handle it
            }
        }
    }, [onLocationUpdate, shouldUpdate, config.debugMode]);

    // Create GPS position from GeolocationPosition
    const processGeolocationUpdate = useCallback((geolocationPosition: GeolocationPosition) => {
        const coords = geolocationPosition.coords;
        const position: GPSPosition = {
            latitude: coords.latitude,
            longitude: coords.longitude,
            accuracy: coords.accuracy,
            timestamp: Date.now(),
        };

        // Filter GPS noise: buggies max ~20 km/h. Implied speed > 15 m/s with poor accuracy = jump
        const lastGood = lastGoodPositionRef.current;
        if (lastGood) {
            const distance = calculateDistance(lastGood, position);
            const timeDelta = (position.timestamp - lastGood.timestamp) / 1000;
            const impliedSpeed = timeDelta > 0 ? distance / timeDelta : 0;

            // Track movement state for adaptive smoothing
            movingRef.current = distance > 2 && timeDelta > 0 && impliedSpeed > 0.5;

            if (impliedSpeed > 15 && (coords.accuracy ?? 0) > 20) {
                if (config.debugMode) {
                    console.warn(`[GPS] Jump filtered: ${impliedSpeed.toFixed(1)} m/s, accuracy ${coords.accuracy}m`);
                }
                return;
            }
        }
        lastGoodPositionRef.current = position;

        // Apply EMA smoothing to reduce GPS noise
        const smoothed = smoothPosition(position);
        debouncedUpdate(smoothed);
    }, [debouncedUpdate, smoothPosition, calculateDistance, config.debugMode]);

    // Get current cached position
    const getCachedPosition = useCallback((): GPSPosition | null => {
        return lastPositionRef.current;
    }, []);

    // Force update (bypass debouncing)
    const forceUpdate = useCallback(async (position: GPSPosition) => {
        updateInProgressRef.current = true;
        try {
            await onLocationUpdate(position);
            lastPositionRef.current = position;
            consecutiveSkipsRef.current = 0;
        } finally {
            updateInProgressRef.current = false;
        }
    }, [onLocationUpdate]);

    // Cleanup function
    const cleanup = useCallback(() => {
        if (queuedUpdateRef.current) {
            clearTimeout(queuedUpdateRef.current);
            queuedUpdateRef.current = null;
        }
        updateInProgressRef.current = false;
        lastGoodPositionRef.current = null;
        smoothedPositionRef.current = null;
        movingRef.current = false;
    }, []);

    return {
        processGeolocationUpdate,
        debouncedUpdate,
        forceUpdate,
        getCachedPosition,
        cleanup,
        isUpdateInProgress: () => updateInProgressRef.current,
        getConsecutiveSkips: () => consecutiveSkipsRef.current,
    };
};