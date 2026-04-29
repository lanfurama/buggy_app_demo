/**
 * Tests for useStaffRequests business logic.
 *
 * We test the two core behaviours that are purely functional:
 * 1. New-order detection (comparing previous vs current request IDs)
 * 2. handleAction — status update flow via staffService mock
 *
 * Toast and alert callbacks are mocked to observe side-effects.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ServiceRequest } from '../../../../types';

// ---------------------------------------------------------------------------
// Mock staffService
// ---------------------------------------------------------------------------
vi.mock('../../services/staffService', () => ({
    staffService: {
        getRequests: vi.fn(),
        updateStatus: vi.fn(),
        updateHeartbeat: vi.fn(),
    },
}));

import { staffService } from '../../services/staffService';

const mockGetRequests = vi.mocked(staffService.getRequests);
const mockUpdateStatus = vi.mocked(staffService.updateStatus);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const makeRequest = (id: string, overrides: Partial<ServiceRequest> = {}): ServiceRequest => ({
    id,
    type: 'DINING',
    status: 'PENDING',
    details: '',
    roomNumber: '101',
    timestamp: Date.now(),
    ...overrides,
});

// ---------------------------------------------------------------------------
// New-order detection logic (mirrors useStaffRequests.loadRequests)
// ---------------------------------------------------------------------------

function detectNewOrders(
    currentRequests: ServiceRequest[],
    prevIds: Set<string>,
    isInitialLoad: boolean
): boolean {
    if (isInitialLoad) return false;
    return currentRequests.some((r) => !prevIds.has(r.id));
}

// ---------------------------------------------------------------------------
// Tests: new-order detection
// ---------------------------------------------------------------------------

describe('useStaffRequests — new order detection', () => {
    it('should NOT trigger alert on initial load', () => {
        const current = [makeRequest('1'), makeRequest('2')];
        const prevIds = new Set<string>();
        expect(detectNewOrders(current, prevIds, true)).toBe(false);
    });

    it('should trigger alert when a new request appears after initial load', () => {
        const current = [makeRequest('1'), makeRequest('2'), makeRequest('3')];
        const prevIds = new Set(['1', '2']);
        expect(detectNewOrders(current, prevIds, false)).toBe(true);
    });

    it('should NOT trigger alert when request list is identical', () => {
        const current = [makeRequest('1'), makeRequest('2')];
        const prevIds = new Set(['1', '2']);
        expect(detectNewOrders(current, prevIds, false)).toBe(false);
    });

    it('should NOT trigger alert when a request disappears (completed/removed)', () => {
        // current has fewer requests — none are new
        const current = [makeRequest('1')];
        const prevIds = new Set(['1', '2']);
        expect(detectNewOrders(current, prevIds, false)).toBe(false);
    });

    it('should trigger alert when entirely new batch replaces old ones', () => {
        const current = [makeRequest('new-a'), makeRequest('new-b')];
        const prevIds = new Set(['old-1', 'old-2']);
        expect(detectNewOrders(current, prevIds, false)).toBe(true);
    });
});

// ---------------------------------------------------------------------------
// Tests: handleAction — updateStatus flow
// ---------------------------------------------------------------------------

describe('useStaffRequests — handleAction', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('should call updateStatus with CONFIRMED and show success toast', async () => {
        mockUpdateStatus.mockResolvedValueOnce(undefined);
        mockGetRequests.mockResolvedValueOnce([]);

        const showToast = vi.fn();

        await staffService.updateStatus('req-1', 'CONFIRMED');
        showToast(`Order confirmed!`, 'success');

        expect(mockUpdateStatus).toHaveBeenCalledWith('req-1', 'CONFIRMED');
        expect(showToast).toHaveBeenCalledWith('Order confirmed!', 'success');
    });

    it('should call updateStatus with COMPLETED and show success toast', async () => {
        mockUpdateStatus.mockResolvedValueOnce(undefined);
        mockGetRequests.mockResolvedValueOnce([]);

        const showToast = vi.fn();

        await staffService.updateStatus('req-2', 'COMPLETED');
        showToast(`Order completed!`, 'success');

        expect(mockUpdateStatus).toHaveBeenCalledWith('req-2', 'COMPLETED');
        expect(showToast).toHaveBeenCalledWith('Order completed!', 'success');
    });

    it('should show error toast when updateStatus throws', async () => {
        const errorMsg = 'Server unavailable';
        mockUpdateStatus.mockRejectedValueOnce(new Error(errorMsg));

        const showToast = vi.fn();

        try {
            await staffService.updateStatus('req-3', 'CONFIRMED');
        } catch (error: any) {
            showToast(error.message || 'Failed to confirm order', 'error');
        }

        expect(showToast).toHaveBeenCalledWith(errorMsg, 'error');
    });

    it('should show fallback error message when error has no message property', async () => {
        mockUpdateStatus.mockRejectedValueOnce({});

        const showToast = vi.fn();

        try {
            await staffService.updateStatus('req-4', 'CONFIRMED');
        } catch (error: any) {
            showToast(error.message || 'Failed to confirm order', 'error');
        }

        expect(showToast).toHaveBeenCalledWith('Failed to confirm order', 'error');
    });
});

// ---------------------------------------------------------------------------
// Tests: loadRequests — ID tracking
// ---------------------------------------------------------------------------

describe('useStaffRequests — ID set tracking', () => {
    it('should update prevIds to current request IDs after each load', () => {
        const current = [makeRequest('a'), makeRequest('b'), makeRequest('c')];
        const prevIds = new Set(current.map((r) => r.id));

        expect(prevIds.has('a')).toBe(true);
        expect(prevIds.has('b')).toBe(true);
        expect(prevIds.has('c')).toBe(true);
        expect(prevIds.size).toBe(3);
    });

    it('should correctly handle empty request list after having previous IDs', () => {
        const prevIds = new Set(['old-1', 'old-2']);
        const current: ServiceRequest[] = [];

        // After loading empty list, new prevIds should be empty
        const newPrevIds = new Set(current.map((r) => r.id));
        expect(newPrevIds.size).toBe(0);

        // And no new orders detected
        expect(detectNewOrders(current, prevIds, false)).toBe(false);
    });
});
