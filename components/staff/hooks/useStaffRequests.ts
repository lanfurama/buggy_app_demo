import { useState, useEffect, useRef, useCallback } from 'react';
import { ServiceRequest, User, UserRole } from '../../../types';
import { staffService } from '../services/staffService';
import { useAdaptivePolling } from '../../../hooks/useAdaptivePolling';

export const useStaffRequests = (user: User, showToast: (msg: string, type?: 'success' | 'error') => void, setNewOrderAlert: (val: boolean) => void) => {
    const [requests, setRequests] = useState<ServiceRequest[]>([]);
    const prevRequestIds = useRef<Set<string>>(new Set());
    const isInitialLoad = useRef(true);

    const loadRequests = async () => {
        try {
            const currentRequests = await staffService.getRequests(true);

            // Detect genuinely new orders by comparing IDs
            if (!isInitialLoad.current) {
                const currentIds = new Set(currentRequests.map(r => r.id));
                const hasNewOrder = currentRequests.some(r => !prevRequestIds.current.has(r.id));
                if (hasNewOrder) {
                    setNewOrderAlert(true);
                }
            }

            prevRequestIds.current = new Set(currentRequests.map(r => r.id));
            isInitialLoad.current = false;
            setRequests(currentRequests);
        } catch (e) { console.error('Failed to load requests:', e); }
    };

    useEffect(() => { loadRequests(); }, []);

    useAdaptivePolling(loadRequests, { activeInterval: 5000, idleInterval: 20000, backgroundInterval: 60000 });

    useAdaptivePolling(async () => {
        if (user.id && (user.role === UserRole.STAFF || user.role === UserRole.SUPERVISOR)) {
            await staffService.updateHeartbeat(user.id);
        }
    }, { activeInterval: 30000, idleInterval: 60000 });

    const [loadingIds, setLoadingIds] = useState<Set<string>>(new Set());

    const handleAction = useCallback(async (id: string, newStatus: 'CONFIRMED' | 'COMPLETED') => {
        if (loadingIds.has(id)) return;
        setLoadingIds(prev => new Set(prev).add(id));
        try {
            await staffService.updateStatus(id, newStatus);
            showToast(`Order ${newStatus === 'CONFIRMED' ? 'confirmed' : 'completed'}!`, 'success');
            await loadRequests();
        } catch (error: any) {
            console.error('Failed to update status:', error);
            showToast(error.message || `Failed to ${newStatus.toLowerCase()} order`, 'error');
        } finally {
            setLoadingIds(prev => { const next = new Set(prev); next.delete(id); return next; });
        }
    }, [loadingIds, showToast, loadRequests]);

    const isActionLoading = useCallback((id: string) => loadingIds.has(id), [loadingIds]);

    return { requests, handleAction, isActionLoading, refreshRequests: loadRequests };
};
