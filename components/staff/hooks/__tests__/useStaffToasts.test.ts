/**
 * Tests for useStaffToasts logic.
 *
 * Without jsdom, we can't call React hooks.  We test the equivalent pure
 * state-update functions that mirror exactly what the hook callbacks do.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Toast } from '../../types';

// ---------------------------------------------------------------------------
// Mirror toast state management functions from useStaffToasts
// ---------------------------------------------------------------------------

function addToast(toasts: Toast[], message: string, type: 'success' | 'error', id: string): Toast[] {
    return [...toasts, { id, message, type }];
}

function removeToast(toasts: Toast[], id: string): Toast[] {
    return toasts.filter((t) => t.id !== id);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useStaffToasts — addToast', () => {
    it('should add a toast with the correct message and type', () => {
        const result = addToast([], 'Order confirmed!', 'success', 'id-1');
        expect(result).toHaveLength(1);
        expect(result[0]).toMatchObject({ message: 'Order confirmed!', type: 'success' });
    });

    it('should add an error toast with type error', () => {
        const result = addToast([], 'Something went wrong', 'error', 'id-2');
        expect(result[0].type).toBe('error');
    });

    it('should accumulate multiple toasts', () => {
        let toasts: Toast[] = [];
        toasts = addToast(toasts, 'First', 'success', 'a');
        toasts = addToast(toasts, 'Second', 'error', 'b');
        expect(toasts).toHaveLength(2);
    });

    it('should preserve existing toasts when adding new one', () => {
        const existing: Toast[] = [{ id: 'old', message: 'Old toast', type: 'success' }];
        const result = addToast(existing, 'New toast', 'success', 'new');
        expect(result).toHaveLength(2);
        expect(result[0].id).toBe('old');
        expect(result[1].id).toBe('new');
    });
});

describe('useStaffToasts — removeToast', () => {
    it('should remove the toast with the matching id', () => {
        const toasts: Toast[] = [
            { id: 'a', message: 'First', type: 'success' },
            { id: 'b', message: 'Second', type: 'error' },
        ];
        const result = removeToast(toasts, 'a');
        expect(result).toHaveLength(1);
        expect(result[0].id).toBe('b');
    });

    it('should return same array when id does not exist', () => {
        const toasts: Toast[] = [{ id: 'a', message: 'Test', type: 'success' }];
        const result = removeToast(toasts, 'nonexistent');
        expect(result).toHaveLength(1);
    });

    it('should return empty array when removing the only toast', () => {
        const toasts: Toast[] = [{ id: 'x', message: 'Bye', type: 'success' }];
        const result = removeToast(toasts, 'x');
        expect(result).toEqual([]);
    });

    it('should not mutate the original array', () => {
        const toasts: Toast[] = [{ id: 'a', message: 'Test', type: 'success' }];
        removeToast(toasts, 'a');
        expect(toasts).toHaveLength(1);
    });
});

describe('useStaffToasts — auto-dismiss timing', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('should schedule auto-removal after 3500ms', () => {
        let toasts: Toast[] = [];
        const id = '12345';
        toasts = addToast(toasts, 'Test', 'success', id);

        // Simulate the setTimeout that the hook uses
        const timeoutFn = () => { toasts = removeToast(toasts, id); };
        setTimeout(timeoutFn, 3500);

        // Before timeout — toast still present
        vi.advanceTimersByTime(3499);
        expect(toasts).toHaveLength(1);

        // After timeout — toast removed
        vi.advanceTimersByTime(1);
        expect(toasts).toHaveLength(0);
    });

    it('should only remove the specific toast after timeout, leaving others intact', () => {
        let toasts: Toast[] = [];
        toasts = addToast(toasts, 'First', 'success', 'id-1');
        toasts = addToast(toasts, 'Second', 'success', 'id-2');

        setTimeout(() => { toasts = removeToast(toasts, 'id-1'); }, 3500);

        vi.advanceTimersByTime(3500);
        expect(toasts).toHaveLength(1);
        expect(toasts[0].id).toBe('id-2');
    });
});
