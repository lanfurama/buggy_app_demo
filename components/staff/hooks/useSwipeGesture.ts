import React, { useRef, useCallback } from 'react';

interface SwipeOptions {
    onSwipeLeft?: () => void;
    onSwipeRight?: () => void;
    threshold?: number; // min px to trigger, default 80
}

export const useSwipeGesture = (options: SwipeOptions) => {
    const { onSwipeLeft, onSwipeRight, threshold = 80 } = options;
    const startX = useRef(0);
    const startY = useRef(0);
    const currentX = useRef(0);
    const swiping = useRef(false);

    const onTouchStart = useCallback((e: React.TouchEvent) => {
        startX.current = e.touches[0].clientX;
        startY.current = e.touches[0].clientY;
        currentX.current = startX.current;
        swiping.current = true;
    }, []);

    const onTouchMove = useCallback((e: React.TouchEvent) => {
        if (!swiping.current) return;
        currentX.current = e.touches[0].clientX;
        // If vertical movement dominates, cancel swipe
        const dy = Math.abs(e.touches[0].clientY - startY.current);
        const dx = Math.abs(currentX.current - startX.current);
        if (dy > dx) {
            swiping.current = false;
        }
    }, []);

    const onTouchEnd = useCallback(() => {
        if (!swiping.current) return;
        swiping.current = false;
        const diff = currentX.current - startX.current;
        if (diff > threshold && onSwipeRight) {
            onSwipeRight();
        } else if (diff < -threshold && onSwipeLeft) {
            onSwipeLeft();
        }
    }, [onSwipeLeft, onSwipeRight, threshold]);

    return { onTouchStart, onTouchMove, onTouchEnd };
};
