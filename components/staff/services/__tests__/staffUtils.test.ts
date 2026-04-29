import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
    formatTime,
    getElapsedTime,
    isUrgent,
    getStatusStyle,
    getTypeStyle,
    parseOrderDetails,
} from '../staffUtils';
import type { ServiceRequest } from '../../../../types';

// ---------------------------------------------------------------------------
// Helpers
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
// formatTime
// ---------------------------------------------------------------------------

describe('formatTime', () => {
    it('should return "-" when timestamp is undefined', () => {
        expect(formatTime(undefined)).toBe('-');
    });

    it('should return "-" when timestamp is 0 (falsy)', () => {
        expect(formatTime(0)).toBe('-');
    });

    it('should format a valid timestamp as HH:MM (12h or 24h locale)', () => {
        // toLocaleTimeString output varies by locale/OS: "08:05", "8:05 AM", "08:05 AM"
        // We only verify it contains a colon-separated time portion.
        const ts = new Date('2024-01-15T08:05:00').getTime();
        const result = formatTime(ts);
        expect(result).toMatch(/\d{1,2}:\d{2}/);
    });
});

// ---------------------------------------------------------------------------
// getElapsedTime
// ---------------------------------------------------------------------------

describe('getElapsedTime', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should return "< 1m" when elapsed is less than 1 minute', () => {
        const now = 1_000_000_000;
        vi.setSystemTime(now);
        expect(getElapsedTime(now - 30_000)).toBe('< 1m');
    });

    it('should return "5m" when elapsed is exactly 5 minutes', () => {
        const now = 1_000_000_000;
        vi.setSystemTime(now);
        expect(getElapsedTime(now - 5 * 60_000)).toBe('5m');
    });

    it('should return "59m" when elapsed is 59 minutes', () => {
        const now = 1_000_000_000;
        vi.setSystemTime(now);
        expect(getElapsedTime(now - 59 * 60_000)).toBe('59m');
    });

    it('should return "1h 0m" when elapsed is exactly 1 hour', () => {
        const now = 1_000_000_000;
        vi.setSystemTime(now);
        expect(getElapsedTime(now - 60 * 60_000)).toBe('1h 0m');
    });

    it('should return "2h 30m" when elapsed is 2.5 hours', () => {
        const now = 1_000_000_000;
        vi.setSystemTime(now);
        expect(getElapsedTime(now - 150 * 60_000)).toBe('2h 30m');
    });
});

// ---------------------------------------------------------------------------
// isUrgent
// ---------------------------------------------------------------------------

describe('isUrgent', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should return false when elapsed is exactly 15 minutes', () => {
        const now = 1_000_000_000;
        vi.setSystemTime(now);
        // threshold is > 15 min, so exactly 15 min is NOT urgent
        expect(isUrgent(now - 15 * 60_000)).toBe(false);
    });

    it('should return true when elapsed is 15 minutes and 1 millisecond', () => {
        const now = 1_000_000_000;
        vi.setSystemTime(now);
        expect(isUrgent(now - 15 * 60_000 - 1)).toBe(true);
    });

    it('should return false when elapsed is only 5 minutes', () => {
        const now = 1_000_000_000;
        vi.setSystemTime(now);
        expect(isUrgent(now - 5 * 60_000)).toBe(false);
    });

    it('should return true when elapsed is 1 hour', () => {
        const now = 1_000_000_000;
        vi.setSystemTime(now);
        expect(isUrgent(now - 60 * 60_000)).toBe(true);
    });
});

// ---------------------------------------------------------------------------
// getStatusStyle
// ---------------------------------------------------------------------------

describe('getStatusStyle', () => {
    it('should return amber styles for PENDING', () => {
        expect(getStatusStyle('PENDING')).toContain('amber');
    });

    it('should return blue styles for CONFIRMED', () => {
        expect(getStatusStyle('CONFIRMED')).toContain('blue');
    });

    it('should return emerald styles for COMPLETED', () => {
        expect(getStatusStyle('COMPLETED')).toContain('emerald');
    });

    it('should return gray styles for unknown status', () => {
        expect(getStatusStyle('UNKNOWN')).toContain('gray');
    });

    it('should return gray styles for empty string', () => {
        expect(getStatusStyle('')).toContain('gray');
    });
});

// ---------------------------------------------------------------------------
// getTypeStyle
// ---------------------------------------------------------------------------

describe('getTypeStyle', () => {
    const cases: [string, string][] = [
        ['DINING', 'amber'],
        ['SPA', 'pink'],
        ['POOL', 'blue'],
        ['BUTLER', 'purple'],
        ['HOUSEKEEPING', 'emerald'],
    ];

    cases.forEach(([type, color]) => {
        it(`should return ${color} styles for ${type}`, () => {
            expect(getTypeStyle(type)).toContain(color);
        });
    });

    it('should return gray styles for unknown type', () => {
        expect(getTypeStyle('BUGGY')).toContain('gray');
    });

    it('should return gray styles for empty string', () => {
        expect(getTypeStyle('')).toContain('gray');
    });
});

// ---------------------------------------------------------------------------
// parseOrderDetails
// ---------------------------------------------------------------------------

describe('parseOrderDetails', () => {
    it('should return empty arrays when request has no items and no details', () => {
        const req = makeRequest({ items: undefined, details: '' });
        const result = parseOrderDetails(req);
        expect(result.orderItems).toEqual([]);
        expect(result.orderNote).toBe('');
    });

    it('should parse items array using getLocalizedValue name field', () => {
        const req = makeRequest({
            items: [{ id: '1', name: 'Spring Rolls', price: 5, category: 'DINING', description: '' }] as any,
            details: '',
        });
        const result = parseOrderDetails(req);
        expect(result.orderItems).toHaveLength(1);
        expect(result.orderItems[0].name).toBe('Spring Rolls');
    });

    it('should parse items from details string with Items: prefix', () => {
        const req = makeRequest({
            items: undefined,
            details: 'Items: Pho, Banh Mi, Ca Phe Order for: Dinner time',
        });
        const result = parseOrderDetails(req);
        expect(result.orderItems).toHaveLength(3);
        expect(result.orderItems.map((i) => i.name)).toEqual(['Pho', 'Banh Mi', 'Ca Phe']);
    });

    it('should parse orderNote from "Order for:" section in details', () => {
        const req = makeRequest({
            items: undefined,
            details: 'Items: Pizza Order for: Poolside delivery',
        });
        const result = parseOrderDetails(req);
        expect(result.orderNote).toBe('Poolside delivery');
    });

    it('should return empty orderNote when "Order for:" is absent', () => {
        const req = makeRequest({
            items: undefined,
            details: 'Items: Tea, Coffee',
        });
        const result = parseOrderDetails(req);
        expect(result.orderNote).toBe('');
    });

    it('should handle details with no "Items:" prefix — returns empty items', () => {
        const req = makeRequest({
            items: undefined,
            details: 'Guest requested extra towels',
        });
        const result = parseOrderDetails(req);
        expect(result.orderItems).toEqual([]);
    });

    it('should filter out blank item strings after split', () => {
        const req = makeRequest({
            items: undefined,
            details: 'Items: Pho,  , Banh Mi',
        });
        const result = parseOrderDetails(req);
        // blank entries trimmed and filtered
        expect(result.orderItems.every((i) => i.name.length > 0)).toBe(true);
    });

    it('should prioritize items array over details string when both present', () => {
        const req = makeRequest({
            items: [{ id: '1', name: 'Sushi', price: 10, category: 'DINING', description: '' }] as any,
            details: 'Items: Pho',
        });
        const result = parseOrderDetails(req);
        expect(result.orderItems[0].name).toBe('Sushi');
    });

    it('should strip trailing dot from items list in details', () => {
        const req = makeRequest({
            items: undefined,
            details: 'Items: Noodles.',
        });
        const result = parseOrderDetails(req);
        expect(result.orderItems[0].name).toBe('Noodles');
    });
});
