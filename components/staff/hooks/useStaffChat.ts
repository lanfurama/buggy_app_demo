import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { ServiceRequest } from '../../../types';
import { staffService } from '../services/staffService';
import { useAdaptivePolling } from '../../../hooks/useAdaptivePolling';

export const useStaffChat = (requests: ServiceRequest[]) => {
    const [activeChatRequest, setActiveChatRequest] = useState<{ roomNumber: string, type: string } | null>(null);
    const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
    const [flashingChats, setFlashingChats] = useState<Set<string>>(new Set());
    const prevUnreadRef = useRef<Record<string, number>>({});

    // Stabilize dependency: only re-run when request IDs actually change
    const requestKeys = useMemo(
        () => requests.map(r => `${r.roomNumber}_${r.type}`).sort().join(','),
        [requests]
    );

    const checkUnread = useCallback(async () => {
        if (!requestKeys) {
            setUnreadCounts({});
            return;
        }

        try {
            const newUnreadCounts = await staffService.getBatchUnreadCounts(requestKeys);

            const prev = prevUnreadRef.current;
            const newlyUnread: string[] = [];
            Object.entries(newUnreadCounts).forEach(([key, count]) => {
                if (count > (prev[key] || 0)) newlyUnread.push(key);
            });

            if (newlyUnread.length > 0) {
                setFlashingChats(prev => {
                    const next = new Set(prev);
                    newlyUnread.forEach(k => next.add(k));
                    return next;
                });
                setTimeout(() => {
                    setFlashingChats(prev => {
                        const next = new Set(prev);
                        newlyUnread.forEach(k => next.delete(k));
                        return next;
                    });
                }, 4000);
            }
            prevUnreadRef.current = newUnreadCounts;
            setUnreadCounts(newUnreadCounts);
        } catch (e) {
            console.error('Failed to check unread counts:', e);
        }
    }, [requestKeys]);

    useEffect(() => { checkUnread(); }, [checkUnread]);

    useAdaptivePolling(checkUnread, { activeInterval: 10000, idleInterval: 30000, backgroundInterval: 60000 });

    return { activeChatRequest, setActiveChatRequest, unreadCounts, flashingChats };
};
