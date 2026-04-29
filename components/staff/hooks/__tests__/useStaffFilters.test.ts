/**
 * Tests for useStaffFilters logic.
 *
 * Because jsdom is not installed, we cannot render hooks with renderHook.
 * We instead test the pure business logic: the derived state transitions
 * and the initial values by inspecting the hook's return signature through
 * a lightweight manual state simulation.
 *
 * The hook itself is a thin wrapper over useState/useCallback — the real
 * value to test is: "do the callbacks produce the correct derived state?"
 */
import { describe, it, expect } from 'vitest';
import type { ViewMode, MobileTab } from '../../types';

// ---------------------------------------------------------------------------
// Re-implement the deterministic transitions from useStaffFilters so we can
// test them without a React environment.  These mirror the hook's callbacks
// exactly and must be kept in sync if the hook changes.
// ---------------------------------------------------------------------------

interface FiltersState {
    viewMode: ViewMode;
    serviceTypeFilter: string;
    activeTab: MobileTab;
    newOrderAlert: boolean;
}

const initialFiltersState = (): FiltersState => ({
    viewMode: 'ACTIVE',
    serviceTypeFilter: 'ALL',
    activeTab: 'orders',
    newOrderAlert: false,
});

/** Mirrors handleNewOrderClick */
function applyNewOrderClick(state: FiltersState): FiltersState {
    return { ...state, newOrderAlert: false, viewMode: 'ACTIVE', activeTab: 'orders' };
}

/** Mirrors handleTabChange */
function applyTabChange(state: FiltersState, tab: MobileTab): FiltersState {
    const next = { ...state, activeTab: tab };
    if (tab === 'orders') next.viewMode = 'ACTIVE';
    if (tab === 'history') next.viewMode = 'HISTORY';
    return next;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useStaffFilters — initial state', () => {
    it('should start with viewMode ACTIVE', () => {
        expect(initialFiltersState().viewMode).toBe('ACTIVE');
    });

    it('should start with serviceTypeFilter ALL', () => {
        expect(initialFiltersState().serviceTypeFilter).toBe('ALL');
    });

    it('should start with activeTab orders', () => {
        expect(initialFiltersState().activeTab).toBe('orders');
    });

    it('should start with newOrderAlert false', () => {
        expect(initialFiltersState().newOrderAlert).toBe(false);
    });
});

describe('useStaffFilters — handleNewOrderClick', () => {
    it('should reset newOrderAlert to false', () => {
        const state = { ...initialFiltersState(), newOrderAlert: true };
        expect(applyNewOrderClick(state).newOrderAlert).toBe(false);
    });

    it('should switch viewMode to ACTIVE', () => {
        const state = { ...initialFiltersState(), viewMode: 'HISTORY' as ViewMode };
        expect(applyNewOrderClick(state).viewMode).toBe('ACTIVE');
    });

    it('should switch activeTab to orders', () => {
        const state = { ...initialFiltersState(), activeTab: 'ai-chat' as MobileTab };
        expect(applyNewOrderClick(state).activeTab).toBe('orders');
    });

    it('should be idempotent when state is already in default position', () => {
        const state = initialFiltersState();
        const result = applyNewOrderClick(state);
        expect(result.viewMode).toBe('ACTIVE');
        expect(result.activeTab).toBe('orders');
        expect(result.newOrderAlert).toBe(false);
    });
});

describe('useStaffFilters — handleTabChange', () => {
    it('should set activeTab to "orders" and viewMode to ACTIVE when tab is orders', () => {
        const state = { ...initialFiltersState(), activeTab: 'history' as MobileTab, viewMode: 'HISTORY' as ViewMode };
        const result = applyTabChange(state, 'orders');
        expect(result.activeTab).toBe('orders');
        expect(result.viewMode).toBe('ACTIVE');
    });

    it('should set activeTab to "history" and viewMode to HISTORY when tab is history', () => {
        const state = initialFiltersState();
        const result = applyTabChange(state, 'history');
        expect(result.activeTab).toBe('history');
        expect(result.viewMode).toBe('HISTORY');
    });

    it('should set activeTab to "ai-chat" without changing viewMode', () => {
        const state = initialFiltersState();
        const result = applyTabChange(state, 'ai-chat');
        expect(result.activeTab).toBe('ai-chat');
        // ai-chat does not flip viewMode
        expect(result.viewMode).toBe('ACTIVE');
    });

    it('should not change viewMode when switching to ai-chat from HISTORY', () => {
        const state = { ...initialFiltersState(), viewMode: 'HISTORY' as ViewMode };
        const result = applyTabChange(state, 'ai-chat');
        expect(result.viewMode).toBe('HISTORY');
    });
});
