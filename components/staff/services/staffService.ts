import { getServiceRequests, updateServiceStatus, getServiceUnreadCount, getServiceBatchUnreadCounts, updateDriverHeartbeat, markDriverOffline } from '../../../services/dataService';
import { ServiceRequest } from '../../../types';

export const staffService = {
    async getRequests(includeCompleted = false): Promise<ServiceRequest[]> {
        const all = await getServiceRequests();
        return includeCompleted ? all : all.filter(r => r.status !== 'COMPLETED');
    },

    async updateStatus(id: string, status: 'CONFIRMED' | 'COMPLETED'): Promise<void> {
        await updateServiceStatus(id, status);
    },

    async getUnreadCount(roomNumber: string, type: string): Promise<number> {
        return getServiceUnreadCount(roomNumber, type, 'staff');
    },

    async getBatchUnreadCounts(keys: string): Promise<Record<string, number>> {
        return getServiceBatchUnreadCounts(keys, 'staff');
    },

    async updateHeartbeat(userId: string): Promise<void> {
        await updateDriverHeartbeat(userId);
    },

    async setOffline(userId: string): Promise<void> {
        await markDriverOffline(userId);
    }
};
