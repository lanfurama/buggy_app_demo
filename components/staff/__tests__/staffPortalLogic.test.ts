/**
 * Tests for StaffPortal pure computation logic.
 *
 * StaffPortal.tsx contains two useMemo blocks with non-trivial business rules:
 * 1. filteredRequests — filter + sort
 * 2. activeCount / pendingCount / confirmedCount / deptCounts
 *
 * We extract and test these as pure functions.
 */
import { describe, it, expect } from 'vitest';
import type { ServiceRequest, User } from '../../../types';
import { UserRole } from '../../../types';
import type { ViewMode, ServiceTypeFilter } from '../types';

// ---------------------------------------------------------------------------
// Mirrors of the two useMemo computations from StaffPortal
// ---------------------------------------------------------------------------

function computeFilteredRequests(
    requests: ServiceRequest[],
    user: Pick<User, 'role' | 'department'>,
    serviceTypeFilter: ServiceTypeFilter,
    viewMode: ViewMode
): ServiceRequest[] {
    return requests
        .filter((req) => {
            if (req.type === 'BUGGY') return false;
            if (
                user.role !== UserRole.SUPERVISOR &&
                user.department &&
                user.department !== 'All' &&
                req.type !== user.department.toUpperCase()
            ) return false;
            if (serviceTypeFilter !== 'ALL' && req.type !== serviceTypeFilter) return false;
            return viewMode === 'ACTIVE'
                ? req.status === 'PENDING' || req.status === 'CONFIRMED'
                : req.status === 'COMPLETED';
        })
        .sort((a, b) => {
            if (viewMode !== 'ACTIVE') return b.timestamp - a.timestamp;
            if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
            if (b.status === 'PENDING' && a.status !== 'PENDING') return 1;
            return b.timestamp - a.timestamp;
        });
}

function computeCounts(requests: ServiceRequest[], viewMode: ViewMode) {
    let active = 0, pending = 0, confirmed = 0;
    const depts: Record<string, number> = { ALL: 0, DINING: 0, SPA: 0, POOL: 0, BUTLER: 0, HOUSEKEEPING: 0 };
    requests.forEach((r) => {
        if (r.type === 'BUGGY') return;
        const isActive = r.status === 'PENDING' || r.status === 'CONFIRMED';
        const isHistory = r.status === 'COMPLETED';
        if (isActive) active++;
        if (r.status === 'PENDING') pending++;
        if (r.status === 'CONFIRMED') confirmed++;
        const matchStatus = viewMode === 'ACTIVE' ? isActive : isHistory;
        if (matchStatus) {
            depts.ALL++;
            if (depts[r.type] !== undefined) depts[r.type]++;
        }
    });
    return { activeCount: active, pendingCount: pending, confirmedCount: confirmed, deptCounts: depts };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const staffUser: Pick<User, 'role' | 'department'> = {
    role: UserRole.STAFF,
    department: 'All',
};

const supervisorUser: Pick<User, 'role' | 'department'> = {
    role: UserRole.SUPERVISOR,
    department: 'All',
};

let nowCounter = 1_000_000_000;
const makeRequest = (overrides: Partial<ServiceRequest> = {}): ServiceRequest => ({
    id: 'req-1',
    type: 'DINING',
    status: 'PENDING',
    details: '',
    roomNumber: '101',
    timestamp: nowCounter++,
    ...overrides,
});

// ---------------------------------------------------------------------------
// filteredRequests — BUGGY filtering
// ---------------------------------------------------------------------------

describe('computeFilteredRequests — BUGGY exclusion', () => {
    it('should exclude BUGGY type requests regardless of status', () => {
        const requests = [
            makeRequest({ type: 'BUGGY', status: 'PENDING' }),
            makeRequest({ type: 'DINING', status: 'PENDING' }),
        ];
        const result = computeFilteredRequests(requests, staffUser, 'ALL', 'ACTIVE');
        expect(result.every((r) => r.type !== 'BUGGY')).toBe(true);
        expect(result).toHaveLength(1);
    });
});

// ---------------------------------------------------------------------------
// filteredRequests — department filtering
// ---------------------------------------------------------------------------

describe('computeFilteredRequests — department restriction', () => {
    it('should only show requests matching staff department when department is not All', () => {
        const diningStaff: Pick<User, 'role' | 'department'> = {
            role: UserRole.STAFF,
            department: 'Dining',
        };
        const requests = [
            makeRequest({ type: 'DINING', status: 'PENDING' }),
            makeRequest({ type: 'SPA', status: 'PENDING' }),
            makeRequest({ type: 'POOL', status: 'PENDING' }),
        ];
        const result = computeFilteredRequests(requests, diningStaff, 'ALL', 'ACTIVE');
        expect(result).toHaveLength(1);
        expect(result[0].type).toBe('DINING');
    });

    it('should show all service types when department is All', () => {
        const requests = [
            makeRequest({ id: '1', type: 'DINING', status: 'PENDING' }),
            makeRequest({ id: '2', type: 'SPA', status: 'PENDING' }),
            makeRequest({ id: '3', type: 'POOL', status: 'PENDING' }),
        ];
        const result = computeFilteredRequests(requests, staffUser, 'ALL', 'ACTIVE');
        expect(result).toHaveLength(3);
    });

    it('supervisor should see all departments even with a specific department set', () => {
        const supervisorWithDept: Pick<User, 'role' | 'department'> = {
            role: UserRole.SUPERVISOR,
            department: 'Dining',
        };
        const requests = [
            makeRequest({ id: '1', type: 'DINING', status: 'PENDING' }),
            makeRequest({ id: '2', type: 'SPA', status: 'PENDING' }),
        ];
        // SUPERVISOR bypasses department filter
        const result = computeFilteredRequests(requests, supervisorWithDept, 'ALL', 'ACTIVE');
        expect(result).toHaveLength(2);
    });
});

// ---------------------------------------------------------------------------
// filteredRequests — serviceTypeFilter
// ---------------------------------------------------------------------------

describe('computeFilteredRequests — serviceTypeFilter', () => {
    it('should filter to only SPA requests when serviceTypeFilter is SPA', () => {
        const requests = [
            makeRequest({ id: '1', type: 'DINING', status: 'PENDING' }),
            makeRequest({ id: '2', type: 'SPA', status: 'PENDING' }),
            makeRequest({ id: '3', type: 'SPA', status: 'CONFIRMED' }),
        ];
        const result = computeFilteredRequests(requests, staffUser, 'SPA', 'ACTIVE');
        expect(result.every((r) => r.type === 'SPA')).toBe(true);
        expect(result).toHaveLength(2);
    });

    it('should show all types when serviceTypeFilter is ALL', () => {
        const requests = [
            makeRequest({ id: '1', type: 'DINING', status: 'PENDING' }),
            makeRequest({ id: '2', type: 'POOL', status: 'CONFIRMED' }),
            makeRequest({ id: '3', type: 'HOUSEKEEPING', status: 'PENDING' }),
        ];
        const result = computeFilteredRequests(requests, staffUser, 'ALL', 'ACTIVE');
        expect(result).toHaveLength(3);
    });
});

// ---------------------------------------------------------------------------
// filteredRequests — viewMode
// ---------------------------------------------------------------------------

describe('computeFilteredRequests — viewMode ACTIVE vs HISTORY', () => {
    it('should show only PENDING and CONFIRMED in ACTIVE mode', () => {
        const requests = [
            makeRequest({ id: '1', status: 'PENDING' }),
            makeRequest({ id: '2', status: 'CONFIRMED' }),
            makeRequest({ id: '3', status: 'COMPLETED' }),
        ];
        const result = computeFilteredRequests(requests, staffUser, 'ALL', 'ACTIVE');
        expect(result.map((r) => r.status)).not.toContain('COMPLETED');
        expect(result).toHaveLength(2);
    });

    it('should show only COMPLETED in HISTORY mode', () => {
        const requests = [
            makeRequest({ id: '1', status: 'PENDING' }),
            makeRequest({ id: '2', status: 'COMPLETED' }),
            makeRequest({ id: '3', status: 'COMPLETED' }),
        ];
        const result = computeFilteredRequests(requests, staffUser, 'ALL', 'HISTORY');
        expect(result.every((r) => r.status === 'COMPLETED')).toBe(true);
        expect(result).toHaveLength(2);
    });

    it('should return empty array when no requests match viewMode', () => {
        const requests = [makeRequest({ status: 'PENDING' })];
        const result = computeFilteredRequests(requests, staffUser, 'ALL', 'HISTORY');
        expect(result).toEqual([]);
    });
});

// ---------------------------------------------------------------------------
// filteredRequests — sort order
// ---------------------------------------------------------------------------

describe('computeFilteredRequests — sort order in ACTIVE', () => {
    it('should sort PENDING before CONFIRMED in ACTIVE mode', () => {
        const requests = [
            makeRequest({ id: '1', status: 'CONFIRMED', timestamp: 2000 }),
            makeRequest({ id: '2', status: 'PENDING', timestamp: 1000 }),
        ];
        const result = computeFilteredRequests(requests, staffUser, 'ALL', 'ACTIVE');
        expect(result[0].status).toBe('PENDING');
        expect(result[1].status).toBe('CONFIRMED');
    });

    it('should sort by timestamp descending within same status group', () => {
        const requests = [
            makeRequest({ id: 'old', status: 'PENDING', timestamp: 1000 }),
            makeRequest({ id: 'new', status: 'PENDING', timestamp: 5000 }),
        ];
        const result = computeFilteredRequests(requests, staffUser, 'ALL', 'ACTIVE');
        expect(result[0].id).toBe('new');
        expect(result[1].id).toBe('old');
    });

    it('should sort HISTORY by timestamp descending', () => {
        const requests = [
            makeRequest({ id: 'earlier', status: 'COMPLETED', timestamp: 1000 }),
            makeRequest({ id: 'later', status: 'COMPLETED', timestamp: 9000 }),
        ];
        const result = computeFilteredRequests(requests, staffUser, 'ALL', 'HISTORY');
        expect(result[0].id).toBe('later');
        expect(result[1].id).toBe('earlier');
    });
});

// ---------------------------------------------------------------------------
// computeCounts
// ---------------------------------------------------------------------------

describe('computeCounts', () => {
    it('should count active, pending, and confirmed correctly', () => {
        const requests = [
            makeRequest({ id: '1', type: 'DINING', status: 'PENDING' }),
            makeRequest({ id: '2', type: 'SPA', status: 'CONFIRMED' }),
            makeRequest({ id: '3', type: 'POOL', status: 'COMPLETED' }),
        ];
        const counts = computeCounts(requests, 'ACTIVE');
        expect(counts.activeCount).toBe(2);
        expect(counts.pendingCount).toBe(1);
        expect(counts.confirmedCount).toBe(1);
    });

    it('should exclude BUGGY requests from counts', () => {
        const requests = [
            makeRequest({ id: '1', type: 'BUGGY', status: 'PENDING' }),
            makeRequest({ id: '2', type: 'DINING', status: 'PENDING' }),
        ];
        const counts = computeCounts(requests, 'ACTIVE');
        expect(counts.activeCount).toBe(1);
        expect(counts.pendingCount).toBe(1);
    });

    it('should count deptCounts for ACTIVE viewMode correctly', () => {
        const requests = [
            makeRequest({ id: '1', type: 'DINING', status: 'PENDING' }),
            makeRequest({ id: '2', type: 'DINING', status: 'CONFIRMED' }),
            makeRequest({ id: '3', type: 'SPA', status: 'PENDING' }),
            makeRequest({ id: '4', type: 'DINING', status: 'COMPLETED' }), // not counted in ACTIVE
        ];
        const counts = computeCounts(requests, 'ACTIVE');
        expect(counts.deptCounts.ALL).toBe(3);
        expect(counts.deptCounts.DINING).toBe(2);
        expect(counts.deptCounts.SPA).toBe(1);
        expect(counts.deptCounts.POOL).toBe(0);
    });

    it('should count deptCounts for HISTORY viewMode correctly', () => {
        const requests = [
            makeRequest({ id: '1', type: 'DINING', status: 'COMPLETED' }),
            makeRequest({ id: '2', type: 'SPA', status: 'PENDING' }), // not counted in HISTORY
        ];
        const counts = computeCounts(requests, 'HISTORY');
        expect(counts.deptCounts.ALL).toBe(1);
        expect(counts.deptCounts.DINING).toBe(1);
        expect(counts.deptCounts.SPA).toBe(0);
    });

    it('should return all zeros when requests array is empty', () => {
        const counts = computeCounts([], 'ACTIVE');
        expect(counts.activeCount).toBe(0);
        expect(counts.pendingCount).toBe(0);
        expect(counts.confirmedCount).toBe(0);
        expect(counts.deptCounts.ALL).toBe(0);
    });

    it('should not increment deptCounts for unknown service types', () => {
        // EXTEND_STAY is not in depts — should not throw or add to ALL
        const requests = [
            makeRequest({ id: '1', type: 'EXTEND_STAY' as any, status: 'PENDING' }),
        ];
        const counts = computeCounts(requests, 'ACTIVE');
        // activeCount increments (not BUGGY), but deptCounts[EXTEND_STAY] is undefined
        expect(counts.activeCount).toBe(1);
        expect(counts.deptCounts.ALL).toBe(1); // ALL always increments
        // No crash
    });
});
