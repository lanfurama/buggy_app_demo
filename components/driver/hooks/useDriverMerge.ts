import { useMemo, useState, useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { RideRequest } from '../../../types';
import { BuggyStatus } from '../../../types';
import { Location } from '../../../types';
import { canCombineRides, calculateOptimalMergeRoute } from '../../../services/mergeRideService';
import { resolveLocationCoordinates, calculateDistance, calculateETAFromDriverToPickup } from '../../../services/locationService';

import { getRides } from '../../../services/dataService';
import { apiClient } from '../../../services/apiClient';
import { useToast } from '../../../hooks/useToast';
import { useTranslation } from '../../../contexts/LanguageContext';
import { useDriverVoice } from './useDriverVoice';

export type MergeSuggestion = {
    ride1: RideRequest;
    ride2: RideRequest;
    optimalRoute: {
        pickup: string;
        destination: string;
        routePath: string[];
        segments: import('../../../types').RouteSegment[];
        isChainTrip: boolean;
    };
};

const DISMISSED_STORAGE_KEY = 'driver_dismissed_merge_pairs';

type MergeAcceptResponse =
    | { success: true; baseRide: any; otherRide: any }
    | { success: false; code: string; message: string };

/** Canonical key for an unordered pair, so (A,B) === (B,A). */
function pairKeyOf(id1: string, id2: string): string {
    return [String(id1), String(id2)].sort().join('-');
}

function loadDismissed(): Set<string> {
    if (typeof window === 'undefined') return new Set();
    try {
        const raw = window.sessionStorage.getItem(DISMISSED_STORAGE_KEY);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
    } catch {
        return new Set();
    }
}

function saveDismissed(keys: Set<string>): void {
    if (typeof window === 'undefined') return;
    try {
        window.sessionStorage.setItem(
            DISMISSED_STORAGE_KEY,
            JSON.stringify(Array.from(keys))
        );
    } catch {
        /* quota / private mode — nothing to do */
    }
}

export const useDriverMerge = (
    pendingRides: RideRequest[],
    locations: Location[],
    setRides: Dispatch<SetStateAction<RideRequest[]>>,
    setMyRideId: Dispatch<SetStateAction<string | null>>,
    currentDriverActualId: string | null,
    driverCoords: { lat: number; lng: number } | null,
    hasVehicle: boolean = false,
    vehicleCapacity: number = 6,
    hasActiveRide: boolean = false
) => {
    const toast = useToast();
    const { t } = useTranslation();
    const maxVehicleCapacity = vehicleCapacity;
    const [dismissedPairKeys, setDismissedPairKeys] = useState<Set<string>>(loadDismissed);
    const [isMerging, setIsMerging] = useState(false);
    const { announceRideEvent } = useDriverVoice();

    // Persist every time the set changes (cheap — Set.size typically small)
    useEffect(() => {
        saveDismissed(dismissedPairKeys);
    }, [dismissedPairKeys]);

    const resolveCoord = useCallback(
        (locationName: string) => resolveLocationCoordinates(locationName, locations),
        [locations]
    );

    const calcDist = useCallback(
        (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
            calculateDistance(a, b),
        []
    );

    const mergeSuggestion: MergeSuggestion | null = useMemo(() => {
        if (!hasVehicle) return null;
        if (hasActiveRide) return null;
        if (pendingRides.length < 2) return null;
        for (let i = 0; i < pendingRides.length; i++) {
            for (let j = i + 1; j < pendingRides.length; j++) {
                const r1 = pendingRides[i];
                const r2 = pendingRides[j];
                if (!canCombineRides(r1, r2, maxVehicleCapacity)) continue;
                if (dismissedPairKeys.has(pairKeyOf(r1.id, r2.id))) continue;
                const optimalRoute = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist, driverCoords);
                return { ride1: r1, ride2: r2, optimalRoute };
            }
        }
        return null;
    }, [hasVehicle, hasActiveRide, pendingRides, dismissedPairKeys, resolveCoord, calcDist, maxVehicleCapacity, driverCoords]);

    // Voice announce new merge suggestions
    const prevSuggestionKeyRef = useRef<string | null>(null);
    useEffect(() => {
        if (!mergeSuggestion) {
            prevSuggestionKeyRef.current = null;
            return;
        }
        const key = pairKeyOf(mergeSuggestion.ride1.id, mergeSuggestion.ride2.id);
        if (key === prevSuggestionKeyRef.current) return;
        prevSuggestionKeyRef.current = key;

        announceRideEvent('MERGE_SUGGESTION');
    }, [mergeSuggestion, announceRideEvent]);

    const acceptMerge = useCallback(async () => {
        if (!mergeSuggestion) return;
        if (isMerging) return; // guard double-tap
        if (!currentDriverActualId) {
            toast.error(t('driver_session_invalid'));
            return;
        }

        const { ride1, ride2, optimalRoute } = mergeSuggestion;
        const baseRide = ride1.timestamp <= ride2.timestamp ? ride1 : ride2;
        const otherRide = ride1.timestamp <= ride2.timestamp ? ride2 : ride1;

        const totalGuests = (ride1.guestCount || 1) + (ride2.guestCount || 1);
        const mergedNotes =
            [ride1.notes, ride2.notes].filter((n) => n?.trim()).join(' | ') || '';

        setIsMerging(true);
        try {
            const result = await apiClient.post<MergeAcceptResponse>('/rides/merge-accept', {
                baseRideId: baseRide.id,
                otherRideId: otherRide.id,
                driverId: parseInt(currentDriverActualId, 10),
                merged: {
                    roomNumber: baseRide.roomNumber,
                    guestName: baseRide.guestName || 'Guest',
                    guestCount: baseRide.guestCount || 1,
                    notes: mergedNotes,
                    pickup: optimalRoute.pickup,
                    destination: optimalRoute.destination,
                    timestamp: Math.min(ride1.timestamp, ride2.timestamp),
                    segments: optimalRoute.segments,
                    eta: calculateETAFromDriverToPickup(
                        driverCoords?.lat,
                        driverCoords?.lng,
                        optimalRoute.pickup,
                        locations
                    ) ?? 5,
                },
            });

            if (!result || result.success !== true) {
                // Server-side conflict (another driver took one of the rides, or
                // status changed). Refresh from server so the stale suggestion
                // disappears and the driver sees ground truth.
                const refreshed = await getRides();
                setRides(refreshed);
                const message = result && result.success === false
                    ? result.message
                    : t('driver_toast_merge_failed');
                toast.error(message);
                return;
            }

            setMyRideId(baseRide.id);
            const updatedRides = await getRides();
            setRides(updatedRides);
            const roomsStr = `${ride1.roomNumber}+${ride2.roomNumber}`;
            const msg = t('driver_toast_merge_success')
                .replace('{rooms}', roomsStr)
                .replace('{count}', String(totalGuests));
            toast.success(msg);
            announceRideEvent('MERGE_ACCEPTED');
        } catch (error: any) {
            // Network / unexpected error — refresh to recover state
            if (process.env.NODE_ENV !== 'production') {
                console.error('Failed to merge rides:', error);
            }
            try {
                const refreshed = await getRides();
                setRides(refreshed);
            } catch {
                /* ignore refresh failure */
            }
            const serverMsg =
                error?.response?.body?.message ||
                error?.message ||
                t('driver_toast_merge_failed');
            toast.error(serverMsg);
        } finally {
            setIsMerging(false);
        }
    }, [mergeSuggestion, isMerging, setRides, setMyRideId, currentDriverActualId, toast, t, announceRideEvent]);

    const rejectMerge = useCallback(() => {
        if (!mergeSuggestion) return;
        const key = pairKeyOf(mergeSuggestion.ride1.id, mergeSuggestion.ride2.id);
        setDismissedPairKeys((prev) => {
            if (prev.has(key)) return prev;
            const next = new Set(prev);
            next.add(key);
            return next;
        });
        toast.success(t('driver_toast_merge_rejected'));
    }, [mergeSuggestion, toast, t]);

    return { mergeSuggestion, acceptMerge, rejectMerge, isMerging };
};
