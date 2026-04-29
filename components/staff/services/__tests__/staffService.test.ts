import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Mock the dataService layer — staffService delegates directly to it
// ---------------------------------------------------------------------------
vi.mock('../../../../services/dataService', () => ({
    getServiceRequests: vi.fn(),
    updateServiceStatus: vi.fn(),
    getServiceUnreadCount: vi.fn(),
    getServiceBatchUnreadCounts: vi.fn(),
    updateDriverHeartbeat: vi.fn(),
    markDriverOffline: vi.fn(),
}));

import {
    getServiceRequests,
    updateServiceStatus,
    getServiceUnreadCount,
    getServiceBatchUnreadCounts,
    updateDriverHeartbeat,
    markDriverOffline,
} from '../../../../services/dataService';

import { staffService } from '../staffService';
import type { ServiceRequest } from '../../../../types';

// ---------------------------------------------------------------------------
// Typed mock helpers
// ---------------------------------------------------------------------------

const mockGetServiceRequests = vi.mocked(getServiceRequests);
const mockUpdateServiceStatus = vi.mocked(updateServiceStatus);
const mockGetServiceUnreadCount = vi.mocked(getServiceUnreadCount);
const mockGetServiceBatchUnreadCounts = vi.mocked(getServiceBatchUnreadCounts);
const mockUpdateDriverHeartbeat = vi.mocked(updateDriverHeartbeat);
const mockMarkDriverOffline = vi.mocked(markDriverOffline);

const makeRequest = (overrides: Partial<ServiceRequest> = {}): ServiceRequest => ({
    id: 'req-1',
    type: 'DINING',
    status: 'PENDING',
    details: '',
    roomNumber: '101',
    timestamp: Date.now(),
    ...overrides,
});

// ---------------------------------------------------------------------------
// staffService.getRequests
// ---------------------------------------------------------------------------

describe('staffService.getRequests', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should return only non-COMPLETED requests by default (includeCompleted=false)', async () => {
        const all = [
            makeRequest({ id: '1', status: 'PENDING' }),
            makeRequest({ id: '2', status: 'CONFIRMED' }),
            makeRequest({ id: '3', status: 'COMPLETED' }),
        ];
        mockGetServiceRequests.mockResolvedValueOnce(all);

        const result = await staffService.getRequests();

        expect(result).toHaveLength(2);
        expect(result.every((r) => r.status !== 'COMPLETED')).toBe(true);
    });

    it('should return all requests including COMPLETED when includeCompleted=true', async () => {
        const all = [
            makeRequest({ id: '1', status: 'PENDING' }),
            makeRequest({ id: '2', status: 'COMPLETED' }),
        ];
        mockGetServiceRequests.mockResolvedValueOnce(all);

        const result = await staffService.getRequests(true);

        expect(result).toHaveLength(2);
    });

    it('should return empty array when no requests exist', async () => {
        mockGetServiceRequests.mockResolvedValueOnce([]);
        const result = await staffService.getRequests();
        expect(result).toEqual([]);
    });

    it('should propagate errors thrown by getServiceRequests', async () => {
        mockGetServiceRequests.mockRejectedValueOnce(new Error('DB error'));
        await expect(staffService.getRequests()).rejects.toThrow('DB error');
    });

    it('should return all non-COMPLETED when all requests are active', async () => {
        const all = [
            makeRequest({ id: '1', status: 'PENDING' }),
            makeRequest({ id: '2', status: 'CONFIRMED' }),
        ];
        mockGetServiceRequests.mockResolvedValueOnce(all);

        const result = await staffService.getRequests(false);

        expect(result).toHaveLength(2);
    });
});

// ---------------------------------------------------------------------------
// staffService.updateStatus
// ---------------------------------------------------------------------------

describe('staffService.updateStatus', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should call updateServiceStatus with correct arguments for CONFIRMED', async () => {
        mockUpdateServiceStatus.mockResolvedValueOnce(undefined as any);

        await staffService.updateStatus('req-42', 'CONFIRMED');

        expect(mockUpdateServiceStatus).toHaveBeenCalledOnce();
        expect(mockUpdateServiceStatus).toHaveBeenCalledWith('req-42', 'CONFIRMED');
    });

    it('should call updateServiceStatus with correct arguments for COMPLETED', async () => {
        mockUpdateServiceStatus.mockResolvedValueOnce(undefined as any);

        await staffService.updateStatus('req-99', 'COMPLETED');

        expect(mockUpdateServiceStatus).toHaveBeenCalledWith('req-99', 'COMPLETED');
    });

    it('should propagate errors thrown by updateServiceStatus', async () => {
        mockUpdateServiceStatus.mockRejectedValueOnce(new Error('Network error'));

        await expect(staffService.updateStatus('req-1', 'CONFIRMED')).rejects.toThrow('Network error');
    });
});

// ---------------------------------------------------------------------------
// staffService.getUnreadCount
// ---------------------------------------------------------------------------

describe('staffService.getUnreadCount', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should call getServiceUnreadCount with roomNumber, type, and "staff" role', async () => {
        mockGetServiceUnreadCount.mockResolvedValueOnce(3);

        const count = await staffService.getUnreadCount('204', 'DINING');

        expect(mockGetServiceUnreadCount).toHaveBeenCalledWith('204', 'DINING', 'staff');
        expect(count).toBe(3);
    });

    it('should return 0 when there are no unread messages', async () => {
        mockGetServiceUnreadCount.mockResolvedValueOnce(0);

        const count = await staffService.getUnreadCount('100', 'SPA');
        expect(count).toBe(0);
    });
});

// ---------------------------------------------------------------------------
// staffService.getBatchUnreadCounts
// ---------------------------------------------------------------------------

describe('staffService.getBatchUnreadCounts', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should pass keys string and "staff" role to getServiceBatchUnreadCounts', async () => {
        const mockCounts: Record<string, number> = { '101_DINING': 2, '202_SPA': 0 };
        mockGetServiceBatchUnreadCounts.mockResolvedValueOnce(mockCounts);

        const result = await staffService.getBatchUnreadCounts('101_DINING,202_SPA');

        expect(mockGetServiceBatchUnreadCounts).toHaveBeenCalledWith('101_DINING,202_SPA', 'staff');
        expect(result).toEqual(mockCounts);
    });

    it('should return empty object when keys string is empty', async () => {
        mockGetServiceBatchUnreadCounts.mockResolvedValueOnce({});

        const result = await staffService.getBatchUnreadCounts('');
        expect(result).toEqual({});
    });
});

// ---------------------------------------------------------------------------
// staffService.updateHeartbeat
// ---------------------------------------------------------------------------

describe('staffService.updateHeartbeat', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should call updateDriverHeartbeat with userId', async () => {
        mockUpdateDriverHeartbeat.mockResolvedValueOnce(undefined as any);

        await staffService.updateHeartbeat('user-7');

        expect(mockUpdateDriverHeartbeat).toHaveBeenCalledWith('user-7');
    });

    it('should propagate errors from updateDriverHeartbeat', async () => {
        mockUpdateDriverHeartbeat.mockRejectedValueOnce(new Error('Timeout'));

        await expect(staffService.updateHeartbeat('user-7')).rejects.toThrow('Timeout');
    });
});

// ---------------------------------------------------------------------------
// staffService.setOffline
// ---------------------------------------------------------------------------

describe('staffService.setOffline', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should call markDriverOffline with userId', async () => {
        mockMarkDriverOffline.mockResolvedValueOnce(undefined as any);

        await staffService.setOffline('user-7');

        expect(mockMarkDriverOffline).toHaveBeenCalledWith('user-7');
    });

    it('should propagate errors from markDriverOffline', async () => {
        mockMarkDriverOffline.mockRejectedValueOnce(new Error('Server down'));

        await expect(staffService.setOffline('user-7')).rejects.toThrow('Server down');
    });
});
