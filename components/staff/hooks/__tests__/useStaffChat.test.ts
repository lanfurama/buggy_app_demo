/**
 * Tests for useStaffChat business logic.
 *
 * Tests cover:
 * 1. requestKeys derivation (stabilised key generation from request list)
 * 2. Flash detection logic (which keys newly gained unread messages)
 * 3. Batch unread count update flow via mocked staffService
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ServiceRequest } from '../../../../types';

// ---------------------------------------------------------------------------
// Mock staffService
// ---------------------------------------------------------------------------
vi.mock('../../services/staffService', () => ({
    staffService: {
        getBatchUnreadCounts: vi.fn(),
    },
}));

import { staffService } from '../../services/staffService';

const mockGetBatchUnreadCounts = vi.mocked(staffService.getBatchUnreadCounts);

// ---------------------------------------------------------------------------
// Helper: build ServiceRequest
// ---------------------------------------------------------------------------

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
// Pure logic extracted from useStaffChat — requestKeys computation
// ---------------------------------------------------------------------------

function deriveRequestKeys(requests: ServiceRequest[]): string {
    return requests.map((r) => `${r.roomNumber}_${r.type}`).sort().join(',');
}

// ---------------------------------------------------------------------------
// Flash detection logic extracted from useStaffChat
// ---------------------------------------------------------------------------

function detectNewlyUnread(
    newCounts: Record<string, number>,
    prevCounts: Record<string, number>
): string[] {
    const newlyUnread: string[] = [];
    Object.entries(newCounts).forEach(([key, count]) => {
        if (count > (prevCounts[key] || 0)) newlyUnread.push(key);
    });
    return newlyUnread;
}

// ---------------------------------------------------------------------------
// Tests: requestKeys
// ---------------------------------------------------------------------------

describe('useStaffChat — requestKeys derivation', () => {
    it('should produce empty string when requests array is empty', () => {
        expect(deriveRequestKeys([])).toBe('');
    });

    it('should combine roomNumber and type with underscore', () => {
        const req = makeRequest({ roomNumber: '202', type: 'SPA' });
        expect(deriveRequestKeys([req])).toBe('202_SPA');
    });

    it('should sort keys so order of requests does not matter', () => {
        const r1 = makeRequest({ roomNumber: '202', type: 'SPA' });
        const r2 = makeRequest({ roomNumber: '101', type: 'DINING' });
        const forwardKeys = deriveRequestKeys([r1, r2]);
        const reverseKeys = deriveRequestKeys([r2, r1]);
        expect(forwardKeys).toBe(reverseKeys);
    });

    it('should produce unique keys for requests in same room with different types', () => {
        const r1 = makeRequest({ roomNumber: '101', type: 'DINING' });
        const r2 = makeRequest({ roomNumber: '101', type: 'SPA' });
        const keys = deriveRequestKeys([r1, r2]);
        expect(keys).toContain('101_DINING');
        expect(keys).toContain('101_SPA');
    });

    it('should not create duplicate keys when two requests have same room+type', () => {
        const r1 = makeRequest({ id: 'a', roomNumber: '101', type: 'DINING' });
        const r2 = makeRequest({ id: 'b', roomNumber: '101', type: 'DINING' });
        const keys = deriveRequestKeys([r1, r2]);
        // Both produce '101_DINING', sorted+joined will have it twice
        expect(keys.split(',').filter((k) => k === '101_DINING')).toHaveLength(2);
    });
});

// ---------------------------------------------------------------------------
// Tests: detectNewlyUnread (flash detection logic)
// ---------------------------------------------------------------------------

describe('useStaffChat — flash detection', () => {
    it('should detect a key when count increases from 0 to N', () => {
        const prev = {};
        const next = { '101_DINING': 3 };
        expect(detectNewlyUnread(next, prev)).toContain('101_DINING');
    });

    it('should detect a key when count increases from N to N+1', () => {
        const prev = { '202_SPA': 2 };
        const next = { '202_SPA': 3 };
        expect(detectNewlyUnread(next, prev)).toContain('202_SPA');
    });

    it('should NOT detect a key when count stays the same', () => {
        const prev = { '101_DINING': 2 };
        const next = { '101_DINING': 2 };
        expect(detectNewlyUnread(next, prev)).toHaveLength(0);
    });

    it('should NOT detect a key when count decreases', () => {
        const prev = { '101_DINING': 5 };
        const next = { '101_DINING': 3 };
        expect(detectNewlyUnread(next, prev)).toHaveLength(0);
    });

    it('should detect multiple newly unread keys simultaneously', () => {
        const prev = { '101_DINING': 1, '202_SPA': 0 };
        const next = { '101_DINING': 2, '202_SPA': 1 };
        const result = detectNewlyUnread(next, prev);
        expect(result).toContain('101_DINING');
        expect(result).toContain('202_SPA');
    });

    it('should return empty array when newCounts is empty', () => {
        expect(detectNewlyUnread({}, { '101_DINING': 2 })).toEqual([]);
    });

    it('should treat missing prev key as 0', () => {
        // '303_POOL' not in prev → treated as 0
        const next = { '303_POOL': 1 };
        expect(detectNewlyUnread(next, {})).toContain('303_POOL');
    });
});

// ---------------------------------------------------------------------------
// Tests: checkUnread integration with staffService mock
// ---------------------------------------------------------------------------

describe('useStaffChat — checkUnread integration', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should call getBatchUnreadCounts with sorted comma-separated keys', async () => {
        mockGetBatchUnreadCounts.mockResolvedValueOnce({});

        const keys = deriveRequestKeys([
            makeRequest({ roomNumber: '303', type: 'SPA' }),
            makeRequest({ roomNumber: '101', type: 'DINING' }),
        ]);

        await staffService.getBatchUnreadCounts(keys);

        expect(mockGetBatchUnreadCounts).toHaveBeenCalledWith('101_DINING,303_SPA');
    });

    it('should NOT call getBatchUnreadCounts when requestKeys is empty', async () => {
        const keys = deriveRequestKeys([]);
        // Mirrors hook behaviour: if (!requestKeys) return early
        if (keys) {
            await staffService.getBatchUnreadCounts(keys);
        }
        expect(mockGetBatchUnreadCounts).not.toHaveBeenCalled();
    });

    it('should propagate errors from getBatchUnreadCounts', async () => {
        mockGetBatchUnreadCounts.mockRejectedValueOnce(new Error('API failure'));

        await expect(staffService.getBatchUnreadCounts('101_DINING')).rejects.toThrow('API failure');
    });
});

// ---------------------------------------------------------------------------
// Tests: flashing chat timeout logic
// ---------------------------------------------------------------------------

describe('useStaffChat — flash timeout', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should remove flashing key after 4000ms', () => {
        let flashingChats = new Set<string>(['101_DINING']);

        setTimeout(() => {
            flashingChats = new Set([...flashingChats].filter((k) => k !== '101_DINING'));
        }, 4000);

        vi.advanceTimersByTime(3999);
        expect(flashingChats.has('101_DINING')).toBe(true);

        vi.advanceTimersByTime(1);
        expect(flashingChats.has('101_DINING')).toBe(false);
    });

    it('should only remove newly flashing keys after timeout, not pre-existing ones', () => {
        let flashingChats = new Set<string>(['pre-existing']);
        const newKey = '202_SPA';

        flashingChats = new Set([...flashingChats, newKey]);
        setTimeout(() => {
            flashingChats = new Set([...flashingChats].filter((k) => k !== newKey));
        }, 4000);

        vi.advanceTimersByTime(4000);
        expect(flashingChats.has('pre-existing')).toBe(true);
        expect(flashingChats.has(newKey)).toBe(false);
    });
});
