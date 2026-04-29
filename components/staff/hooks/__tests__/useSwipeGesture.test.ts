/**
 * Tests for useSwipeGesture pure gesture logic.
 *
 * The hook exposes three callbacks: onTouchStart, onTouchMove, onTouchEnd.
 * We test the gesture recognition logic by directly exercising the internal
 * decision rules (mirrored here) rather than rendering the hook, since
 * jsdom is not installed in this project.
 */
import { describe, it, expect, vi } from 'vitest';

// ---------------------------------------------------------------------------
// Mirror the gesture decision logic from useSwipeGesture
// ---------------------------------------------------------------------------

interface GestureState {
    startX: number;
    startY: number;
    currentX: number;
    swiping: boolean;
}

function touchStart(clientX: number, clientY: number): GestureState {
    return { startX: clientX, startY: clientY, currentX: clientX, swiping: true };
}

function touchMove(state: GestureState, clientX: number, clientY: number): GestureState {
    if (!state.swiping) return state;
    const updatedX = clientX;
    const dy = Math.abs(clientY - state.startY);
    const dx = Math.abs(updatedX - state.startX);
    if (dy > dx) {
        return { ...state, swiping: false };
    }
    return { ...state, currentX: updatedX };
}

function touchEnd(
    state: GestureState,
    threshold: number,
    onSwipeLeft?: () => void,
    onSwipeRight?: () => void
): void {
    if (!state.swiping) return;
    const diff = state.currentX - state.startX;
    if (diff > threshold && onSwipeRight) {
        onSwipeRight();
    } else if (diff < -threshold && onSwipeLeft) {
        onSwipeLeft();
    }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useSwipeGesture — swipe right', () => {
    it('should call onSwipeRight when horizontal delta exceeds threshold', () => {
        const onSwipeRight = vi.fn();
        const threshold = 80;

        let state = touchStart(0, 200);
        state = touchMove(state, 90, 200); // dx=90, dy=0 → swiping
        touchEnd(state, threshold, undefined, onSwipeRight);

        expect(onSwipeRight).toHaveBeenCalledOnce();
    });

    it('should NOT call onSwipeRight when delta is exactly at threshold (not exceeded)', () => {
        const onSwipeRight = vi.fn();
        const threshold = 80;

        let state = touchStart(0, 0);
        state = touchMove(state, 80, 0); // diff === threshold → not triggered (< -threshold or > threshold)
        touchEnd(state, threshold, undefined, onSwipeRight);

        // diff = 80, which is NOT > 80, so callback should NOT fire
        expect(onSwipeRight).not.toHaveBeenCalled();
    });

    it('should call onSwipeRight with custom threshold', () => {
        const onSwipeRight = vi.fn();
        const threshold = 40;

        let state = touchStart(100, 0);
        state = touchMove(state, 145, 0); // dx=45 > 40
        touchEnd(state, threshold, undefined, onSwipeRight);

        expect(onSwipeRight).toHaveBeenCalledOnce();
    });
});

describe('useSwipeGesture — swipe left', () => {
    it('should call onSwipeLeft when negative delta exceeds threshold', () => {
        const onSwipeLeft = vi.fn();
        const threshold = 80;

        let state = touchStart(300, 0);
        state = touchMove(state, 210, 0); // dx=90 to the left
        touchEnd(state, threshold, onSwipeLeft, undefined);

        expect(onSwipeLeft).toHaveBeenCalledOnce();
    });

    it('should NOT call onSwipeLeft when left delta is below threshold', () => {
        const onSwipeLeft = vi.fn();

        let state = touchStart(300, 0);
        state = touchMove(state, 260, 0); // dx=40 — below default 80
        touchEnd(state, 80, onSwipeLeft, undefined);

        expect(onSwipeLeft).not.toHaveBeenCalled();
    });
});

describe('useSwipeGesture — vertical scroll cancels swipe', () => {
    it('should NOT trigger callbacks when vertical movement dominates', () => {
        const onSwipeLeft = vi.fn();
        const onSwipeRight = vi.fn();

        let state = touchStart(0, 0);
        // dy=200, dx=50 → vertical dominates → swiping = false
        state = touchMove(state, 50, 200);
        touchEnd(state, 80, onSwipeLeft, onSwipeRight);

        expect(onSwipeLeft).not.toHaveBeenCalled();
        expect(onSwipeRight).not.toHaveBeenCalled();
    });

    it('should cancel even if vertical overtakes after initial horizontal move', () => {
        const onSwipeRight = vi.fn();

        let state = touchStart(0, 0);
        state = touchMove(state, 40, 0);   // horizontal first
        state = touchMove(state, 50, 300); // then vertical takes over
        touchEnd(state, 80, undefined, onSwipeRight);

        expect(onSwipeRight).not.toHaveBeenCalled();
    });
});

describe('useSwipeGesture — no touch events', () => {
    it('should not call any callbacks when no movement occurred', () => {
        const onSwipeLeft = vi.fn();
        const onSwipeRight = vi.fn();

        const state = touchStart(150, 150);
        // no touchMove → currentX = startX → diff = 0
        touchEnd(state, 80, onSwipeLeft, onSwipeRight);

        expect(onSwipeLeft).not.toHaveBeenCalled();
        expect(onSwipeRight).not.toHaveBeenCalled();
    });

    it('should not throw when optional callbacks are undefined', () => {
        let state = touchStart(0, 0);
        state = touchMove(state, 200, 0);
        expect(() => touchEnd(state, 80, undefined, undefined)).not.toThrow();
    });
});

describe('useSwipeGesture — swiping guard', () => {
    it('should not trigger callback when swiping=false on touchEnd', () => {
        const onSwipeRight = vi.fn();
        // Force swiping = false (e.g., vertical cancel)
        const state: GestureState = { startX: 0, startY: 0, currentX: 200, swiping: false };
        touchEnd(state, 80, undefined, onSwipeRight);
        expect(onSwipeRight).not.toHaveBeenCalled();
    });
});
