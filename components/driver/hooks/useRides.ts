import { useState, useRef, useEffect, useCallback } from 'react';
import { useAdaptivePolling } from '../../../hooks/useAdaptivePolling';
import { getRides, getServiceUnreadCount } from '../../../services/dataService';
import { RideRequest, BuggyStatus } from '../../../types';
import { useToast } from '../../../hooks/useToast';
import { useTranslation } from '../../../contexts/LanguageContext';
import { useDriverVoice } from './useDriverVoice';

const POLL_ERROR_TOAST_DEBOUNCE_MS = 30000;
const MAX_RETRY_ATTEMPTS = 3;
const INITIAL_RETRY_DELAY = 1000; // 1 second

export const useRides = (currentDriverActualId: string | null, hasVehicle: boolean = false) => {
    const toast = useToast();
    const { t } = useTranslation();
    const [rides, setRides] = useState<RideRequest[]>([]);
    const [myRideId, setMyRideId] = useState<string | null>(null);
    const [showChat, setShowChat] = useState(false);
    const [hasUnreadChat, setHasUnreadChat] = useState(false);
    const [chatUnreadCount, setChatUnreadCount] = useState(0);
    const showChatRef = useRef(false);
    const { announceRideEvent, stopAnnouncement } = useDriverVoice();
    const announcedRideIdsRef = useRef<Set<string>>(new Set());
    const lastPollErrorToastRef = useRef<number>(0);
    const prevActiveStatusRef = useRef<string | null>(null);
    const prevUnreadCountRef = useRef<number>(0);
    const retryCountRef = useRef<number>(0);
    const retryTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Keep ref in sync with state to avoid stale closures in polling
    useEffect(() => {
        showChatRef.current = showChat;
        if (showChat) stopAnnouncement(); // Stop chat voice loop when driver opens chat
    }, [showChat, stopAnnouncement]);

    // Play notification sound
    const playNotificationSound = useCallback(() => {
        try {
            const audio = new Audio('/sounds/message-receive.mp3');
            audio.volume = 0.5;
            audio.play().catch(() => {});
        } catch (e) {}
    }, []);

    // Retry logic with exponential backoff. Memoised so polling code that
    // takes it as a dependency doesn't re-subscribe on every render —
    // useAdaptivePolling already absorbs callback identity changes via a ref,
    // but stable identity is the right default for any other consumer too.
    const loadRidesWithRetry = useCallback(async (attempt: number = 0): Promise<void> => {
        try {
            const allRides = await getRides();
            retryCountRef.current = 0; // Reset on success

            setRides(allRides);

            // Cleanup announced ride IDs — remove IDs no longer in rides list
            const currentIds = new Set(allRides.map((r) => r.id));
            for (const id of announcedRideIdsRef.current) {
                if (!currentIds.has(id)) announcedRideIdsRef.current.delete(id);
            }

            // Check if I have an active ride (match by driverId).
            // For merged rides: track the base ride. If the base ride is
            // COMPLETED but a satellite is still active, keep tracking the
            // base so the merged card stays visible.
            const isMyDriver = (r: RideRequest) => {
                if (!currentDriverActualId) return false; // wait until we know who we are
                return r.driverId === currentDriverActualId || r.driverId === currentDriverActualId.toString();
            };

            const isActive = (r: RideRequest) =>
                r.status === BuggyStatus.ASSIGNED || r.status === BuggyStatus.ARRIVING || r.status === BuggyStatus.ON_TRIP;

            let active = allRides.find(r => isActive(r) && !r.mergedIntoId && isMyDriver(r));

            // Fallback: if no active base ride, check if a satellite ride is
            // still active — the base ride may already be COMPLETED.
            if (!active) {
                const activeSatellite = allRides.find(r => isActive(r) && r.mergedIntoId && isMyDriver(r));
                if (activeSatellite) {
                    // Point to the base ride so CurrentJobCardMerged renders
                    const baseRide = allRides.find(r => r.id === activeSatellite.mergedIntoId);
                    if (baseRide) active = baseRide;
                }
            }

            if (active) {
                setMyRideId(active.id);

                // Voice announce based on current ride status (handles refresh/reconnect)
                const statusKey = active.isMerged
                    ? (() => {
                        const group = allRides.filter(r => r.id === active.id || r.mergedIntoId === active.id);
                        return group.map(r => r.status).sort().join('-');
                    })()
                    : active.status;

                if (statusKey !== prevActiveStatusRef.current) {
                    prevActiveStatusRef.current = statusKey;

                    if (active.isMerged) {
                        const group = allRides.filter(r => r.id === active.id || r.mergedIntoId === active.id);
                        const hasArriving = group.some(r => r.status === BuggyStatus.ARRIVING);
                        const hasOnTrip = group.some(r => r.status === BuggyStatus.ON_TRIP);
                        const hasCompleted = group.some(r => r.status === BuggyStatus.COMPLETED);

                        if (hasArriving && hasOnTrip) {
                            announceRideEvent('MERGED_NEXT_PICKUP');
                        } else if (hasArriving && hasCompleted) {
                            announceRideEvent('MERGED_REMAINING_PICKUP');
                        } else if (hasArriving) {
                            announceRideEvent('MERGE_ACCEPTED');
                        } else if (hasOnTrip && hasCompleted) {
                            announceRideEvent('MERGED_REMAINING_ONTRIP');
                        } else if (hasOnTrip) {
                            announceRideEvent('MERGED_ALL_ONTRIP');
                        }
                    } else {
                        if (active.status === BuggyStatus.ASSIGNED || active.status === BuggyStatus.ARRIVING) {
                            announceRideEvent('HEADING_TO_PICKUP');
                        } else if (active.status === BuggyStatus.ON_TRIP) {
                            announceRideEvent('ON_TRIP');
                        }
                    }
                }

                // Check for unread messages from Guest for this ride
                if (!showChatRef.current) {
                    try {
                        // Merged: nhiều phòng — cộng unread; luôn trim (khớp ServiceChat khi tách phòng)
                        const raw = active.roomNumber ?? '';
                        const roomNumbers =
                            raw.includes('+')
                                ? raw.split('+').map((r) => r.trim()).filter(Boolean)
                                : [raw.trim()].filter(Boolean);
                        let count = 0;
                        for (const room of roomNumbers) {
                            count += await getServiceUnreadCount(room, 'BUGGY', 'driver');
                        }

                        setChatUnreadCount(count);
                        if (count > 0) {
                            setHasUnreadChat(true);
                            if (count > prevUnreadCountRef.current) {
                                // Tin mới từ khách — báo âm thanh; badge + tab Chat giữ số đến khi tài xế mở chat
                                playNotificationSound();
                                announceRideEvent('NEW_CHAT_MESSAGE');
                            }
                        } else {
                            setHasUnreadChat(false);
                        }
                        prevUnreadCountRef.current = count;
                    } catch (err) {
                        if (process.env.NODE_ENV !== 'production') {
                            console.error('Failed to check unread chat:', err);
                        }
                    }
                } else {
                    setHasUnreadChat(false);
                    setChatUnreadCount(0);
                    prevUnreadCountRef.current = 0;
                }
            } else {
                setMyRideId(null);
                setShowChat(false);
                setHasUnreadChat(false);
                setChatUnreadCount(0);
                prevUnreadCountRef.current = 0;
                prevActiveStatusRef.current = null;

                // Voice announce new ride requests — only when driver is idle and has vehicle
                if (hasVehicle) {
                    const newPendingRides = allRides.filter(
                        (r) => r.status === BuggyStatus.SEARCHING && !announcedRideIdsRef.current.has(r.id)
                    );
                    if (newPendingRides.length > 0) {
                        const newest = newPendingRides[newPendingRides.length - 1];
                        announceRideEvent('NEW_RIDE_REQUEST', {
                            guestCount: newest.guestCount,
                            notes: newest.notes,
                        });
                        for (const r of newPendingRides) {
                            announcedRideIdsRef.current.add(r.id);
                        }
                    }
                }
            }
        } catch (error) {
            if (process.env.NODE_ENV !== 'production') {
                console.error('Failed to load rides:', error);
            }

            // Retry with exponential backoff
            if (attempt < MAX_RETRY_ATTEMPTS) {
                const delay = INITIAL_RETRY_DELAY * Math.pow(2, attempt);
                retryCountRef.current = attempt + 1;

                if (retryTimeoutRef.current) {
                    clearTimeout(retryTimeoutRef.current);
                }

                retryTimeoutRef.current = setTimeout(() => {
                    loadRidesWithRetry(attempt + 1);
                }, delay);
            } else {
                // Max retries reached, show error toast
                retryCountRef.current = 0;
                const now = Date.now();
                if (now - lastPollErrorToastRef.current >= POLL_ERROR_TOAST_DEBOUNCE_MS) {
                    lastPollErrorToastRef.current = now;
                    toast.error(t('driver_toast_load_rides_failed'));
                }
            }
        }
    }, [currentDriverActualId, toast, t, playNotificationSound, announceRideEvent]);

    // Polling for new rides and chat messages - battery optimized
    useAdaptivePolling(() => {
        if (retryTimeoutRef.current) {
            clearTimeout(retryTimeoutRef.current);
            retryTimeoutRef.current = null;
        }
        loadRidesWithRetry();
    }, {
        activeInterval: 3000,      // 3s polling fallback — SSE provides instant updates on top
        idleInterval: 3000,        // Keep 3s even when idle — drivers watch screen passively
        backgroundInterval: 30000,  // 30s when app is backgrounded
        enabled: !!currentDriverActualId,
    });

    // Cleanup on unmount (logout)
    useEffect(() => {
        return () => {
            stopAnnouncement();
            if (retryTimeoutRef.current) {
                clearTimeout(retryTimeoutRef.current);
                retryTimeoutRef.current = null;
            }
        };
    }, [stopAnnouncement]);

    return {
        rides,
        setRides,
        myRideId,
        setMyRideId,
        showChat,
        setShowChat,
        hasUnreadChat,
        setHasUnreadChat,
        chatUnreadCount,
        setChatUnreadCount,
        loadRidesWithRetry,
    };
};
