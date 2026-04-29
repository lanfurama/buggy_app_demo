import React, { useState, useRef } from 'react';
import { getRides, updateRideStatus, updateRide, cancelRide as cancelRideApi } from '../../../services/dataService';
import { apiClient } from '../../../services/apiClient';
import { BuggyStatus, RideRequest } from '../../../types';
import { useToast } from '../../../hooks/useToast';
import { useTranslation } from '../../../contexts/LanguageContext';
import { useErrorRecovery } from '../../../hooks/useErrorRecovery';
import { getDriverId } from '../utils/driverSession';
import { useDriverVoice } from './useDriverVoice';

type RideMutator = (rides: RideRequest[]) => RideRequest[];

interface RideActionConfig<T> {
    /** Unique key written to `loadingAction` so UI can show per-button spinners. */
    loadingKey: string;
    /** Local state mutation applied immediately for snappy UX. */
    optimistic?: RideMutator;
    /** Mutation applied only if the post-error refresh ALSO fails. */
    rollback?: RideMutator;
    /** The actual API call to run. */
    operation: () => Promise<T>;
    /** Side effects to run after success (and after rides have been refreshed). */
    onSuccess?: (result: T) => void;
    successToastKey?: string;
    errorToastKey: string;
}

export const useRideActions = (
    setRides: React.Dispatch<React.SetStateAction<RideRequest[]>>,
    setMyRideId: React.Dispatch<React.SetStateAction<string | null>>,
    setShowChat: React.Dispatch<React.SetStateAction<boolean>>,
    vehicleAssignment: { vehicle_id?: string | number } | null
) => {
    const toast = useToast();
    const { t } = useTranslation();
    const { announceRideEvent } = useDriverVoice();
    const [loadingAction, setLoadingAction] = useState<string | null>(null);
    const loadingActionRef = useRef<string | null>(null);
    const mergeCompleteAnnouncedRef = useRef<string | null>(null);
    const { withOptimisticUpdate } = useErrorRecovery({
        maxRetries: 2,
        enableToast: false, // We handle toasts manually
        debugMode: process.env.NODE_ENV === 'development'
    });

    /** Race a promise against a timeout. Rejects with a clear message if
     *  the promise doesn't settle within `ms` milliseconds. */
    const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> =>
        Promise.race([
            promise,
            new Promise<T>((_, reject) =>
                setTimeout(() => reject(new Error('Request timed out')), ms)
            ),
        ]);

    /**
     * Shared driver-action runner. Handles the "optimistic update → API call →
     * refresh-on-error → fallback rollback" choreography that previously was
     * duplicated (and slightly different) in every mutation. Keeps `acceptRide`
     * separate because it has stricter rollback semantics via
     * `useErrorRecovery.withOptimisticUpdate`.
     */
    const runRideAction = async <T>(cfg: RideActionConfig<T>): Promise<T | undefined> => {
        if (loadingActionRef.current) return undefined;
        loadingActionRef.current = cfg.loadingKey;
        setLoadingAction(cfg.loadingKey);
        try {
            if (cfg.optimistic) setRides(cfg.optimistic);
            const result = await withTimeout(cfg.operation(), 15000);
            const allRides = await withTimeout(getRides(), 10000);
            setRides(allRides);
            cfg.onSuccess?.(result);
            if (cfg.successToastKey) toast.success(t(cfg.successToastKey));
            return result;
        } catch (error) {
            if (process.env.NODE_ENV !== 'production') {
                console.error(`[ride-action ${cfg.loadingKey}] failed:`, error);
            }
            // Best-effort: try to resync from server. If even that fails, fall
            // back to the explicit rollback so we don't leave UI in a fictional
            // optimistic state.
            try {
                const allRides = await getRides();
                setRides(allRides);
            } catch {
                if (cfg.rollback) setRides(cfg.rollback);
            }
            toast.error(t(cfg.errorToastKey));
            return undefined;
        } finally {
            loadingActionRef.current = null;
            setLoadingAction(null);
        }
    };

    const acceptRide = async (id: string) => {
        if (loadingActionRef.current) return;
        const driverId = getDriverId();
        if (!driverId) {
            toast.error(t('driver_session_invalid'));
            return;
        }
        if (!vehicleAssignment?.vehicle_id) {
            toast.error(t('driver_no_vehicle_assigned'));
            return;
        }

        setLoadingAction(id);

        // Uses withOptimisticUpdate for stricter rollback (any error reverts),
        // since accepting a ride is racy: another driver may have grabbed it.
        await withOptimisticUpdate(
            `accept-ride-${id}`,
            () => {
                setRides(prevRides => prevRides.map(ride =>
                    ride.id === id ? { ...ride, status: BuggyStatus.ASSIGNED, driverId } : ride
                ));
                setMyRideId(id);
            },
            () => {
                setRides(prevRides => prevRides.map(ride =>
                    ride.id === id ? { ...ride, status: BuggyStatus.SEARCHING, driverId: undefined } : ride
                ));
                setMyRideId(null);
            },
            async () => {
                const result = await apiClient.post<any>('/rides/accept', {
                    rideId: id,
                    driverId: parseInt(driverId),
                    eta: 5,
                });
                if (!result || !result.success) {
                    throw new Error(result?.message || 'Ride no longer available');
                }
                const allRides = await getRides();
                setRides(allRides);
                return result;
            }
        ).then(() => {
            toast.success(t('driver_toast_accept_success'));
            announceRideEvent('HEADING_TO_PICKUP');
        }).catch((error) => {
            if (process.env.NODE_ENV !== 'production') {
                console.error('Failed to accept ride:', error);
            }
            toast.error(error.message || t('driver_toast_accept_failed'));
        }).finally(() => {
            setLoadingAction(null);
        });
    };

    const pickUpGuest = (id: string) =>
        runRideAction({
            loadingKey: `pickup-${id}`,
            optimistic: (prev) =>
                prev.map((r) =>
                    r.id === id ? { ...r, status: BuggyStatus.ON_TRIP, pickedUpAt: Date.now() } : r
                ),
            rollback: (prev) =>
                prev.map((r) => (r.id === id ? { ...r, status: BuggyStatus.ARRIVING } : r)),
            operation: () => updateRideStatus(id, BuggyStatus.ON_TRIP),
            onSuccess: () => {
                announceRideEvent('ON_TRIP');
            },
            successToastKey: 'driver_toast_pickup_success',
            errorToastKey: 'driver_toast_pickup_failed',
        });

    const completeRide = (id: string) =>
        runRideAction({
            loadingKey: `complete-${id}`,
            operation: () => updateRideStatus(id, BuggyStatus.COMPLETED),
            onSuccess: () => {
                announceRideEvent('GUEST_DROPPED_OFF');
                setShowChat(false);
                setMyRideId(null);
            },
            successToastKey: 'driver_toast_complete_success',
            errorToastKey: 'driver_toast_complete_failed',
        });

    /** For merged rides: pick up one guest (ARRIVING → ON_TRIP for that ride). */
    const pickUpMergedGuest = (rideId: string, baseRideId: string) =>
        runRideAction({
            loadingKey: `pickup-${rideId}`,
            optimistic: (prev) =>
                prev.map((r) => (r.id === rideId ? { ...r, status: BuggyStatus.ON_TRIP, pickedUpAt: Date.now() } : r)),
            rollback: (prev) =>
                prev.map((r) => (r.id === rideId ? { ...r, status: BuggyStatus.ARRIVING } : r)),
            operation: () => updateRideStatus(rideId, BuggyStatus.ON_TRIP),
            onSuccess: () => {
                // Context-aware: check remaining rides in merge group
                setRides((current) => {
                    const groupRides = current.filter(r => r.id === baseRideId || r.mergedIntoId === baseRideId);
                    const hasArriving = groupRides.some(r => r.id !== rideId && r.status === BuggyStatus.ARRIVING);
                    if (hasArriving) {
                        announceRideEvent('MERGED_NEXT_PICKUP');
                    } else {
                        announceRideEvent('MERGED_ALL_ONTRIP');
                    }
                    return current;
                });
            },
            successToastKey: 'driver_toast_merge_step_pick',
            errorToastKey: 'driver_toast_pickup_failed',
        });

    /**
     * For merged rides: drop off one guest (ON_TRIP → COMPLETED for that ride).
     * When ALL rides in the merge group are COMPLETED, auto-clears myRideId.
     * baseRideId is the base ride's ID used to find the group.
     */
    const dropOffMergedGuest = (rideId: string, baseRideId: string) =>
        runRideAction({
            loadingKey: `dropoff-${rideId}`,
            optimistic: (prev) =>
                prev.map((r) => (r.id === rideId ? { ...r, status: BuggyStatus.COMPLETED } : r)),
            rollback: (prev) =>
                prev.map((r) => (r.id === rideId ? { ...r, status: BuggyStatus.ON_TRIP } : r)),
            operation: () => updateRideStatus(rideId, BuggyStatus.COMPLETED),
            onSuccess: () => {
                setRides((current) => {
                    const groupRides = current.filter(r => r.id === baseRideId || r.mergedIntoId === baseRideId);
                    const remaining = groupRides.filter(r => r.id !== rideId);
                    const allDone = remaining.every(r => r.status === BuggyStatus.COMPLETED);

                    if (allDone && mergeCompleteAnnouncedRef.current !== baseRideId) {
                        mergeCompleteAnnouncedRef.current = baseRideId;
                        announceRideEvent('MERGED_ALL_COMPLETED');
                        setShowChat(false);
                        setMyRideId(null);
                    } else if (remaining.some(r => r.status === BuggyStatus.ON_TRIP)) {
                        announceRideEvent('MERGED_REMAINING_ONTRIP');
                    } else if (remaining.some(r => r.status === BuggyStatus.ARRIVING)) {
                        announceRideEvent('MERGED_REMAINING_PICKUP');
                    }
                    return current;
                });
            },
            successToastKey: 'driver_toast_merge_step_drop',
            errorToastKey: 'driver_toast_complete_failed',
        });

    const cancelRide = (id: string) =>
        runRideAction({
            loadingKey: `cancel-${id}`,
            optimistic: (prev) =>
                prev.map((r) => (r.id === id ? { ...r, status: BuggyStatus.CANCELLED } : r)),
            rollback: (prev) =>
                prev.map((r) => (r.id === id ? { ...r, status: BuggyStatus.ASSIGNED } : r)),
            operation: () => cancelRideApi(id),
            onSuccess: () => {
                announceRideEvent('RIDE_CANCELLED');
                setShowChat(false);
                setMyRideId(null);
            },
            successToastKey: 'driver_toast_cancel_success',
            errorToastKey: 'driver_toast_cancel_failed',
        });

    const updateDestination = (rideId: string, destination: string) =>
        runRideAction({
            loadingKey: `dest-${rideId}`,
            optimistic: (rides) =>
                rides.map((r) => (r.id === rideId ? { ...r, destination } : r)),
            rollback: (rides) =>
                rides.map((r) => (r.id === rideId ? { ...r, destination: r.destination } : r)),
            operation: () => updateRide({ id: rideId, destination }),
            successToastKey: 'driver_toast_destination_updated',
            errorToastKey: 'driver_toast_destination_update_failed',
        });

    return {
        loadingAction,
        acceptRide,
        pickUpGuest,
        completeRide,
        cancelRide,
        pickUpMergedGuest,
        dropOffMergedGuest,
        updateDestination,
    };
};
