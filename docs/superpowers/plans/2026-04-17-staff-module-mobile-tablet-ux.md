# Staff Module Mobile/Tablet UX Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Staff Portal for mobile-first (bottom tabs, swipe cards, slide-in detail) and tablet (master-detail split view) using Uber Eats Kitchen + Grab Merchant patterns.

**Architecture:** Mobile uses bottom tab navigation with 3 tabs (Orders/History/AI Chat), swipeable request cards, and a slide-in detail view with integrated chat. Tablet uses a persistent master-detail layout — left panel for filterable request list, right panel for order detail + inline chat. Both share the same data hooks; only layout components differ.

**Tech Stack:** React 19, TypeScript, Tailwind CSS, lucide-react icons. Existing hooks (`useStaffRequests`, `useStaffChat`, `useStaffToasts`) are unchanged. New hooks for swipe gesture detection and responsive layout switching.

**Spec:** `docs/superpowers/specs/2026-04-17-staff-module-mobile-tablet-ux-redesign.md`

---

## File Structure

### New Files
| File | Responsibility |
|------|---------------|
| `components/staff/hooks/useResponsiveLayout.ts` | Detect mobile vs tablet via `matchMedia(768px)`, return `isMobile` boolean |
| `components/staff/hooks/useSwipeGesture.ts` | Touch event handler: detect left/right swipe on a ref element, fire callbacks |
| `components/staff/components/BottomTabBar.tsx` | Mobile-only fixed bottom navigation (Orders / History / AI Chat) |
| `components/staff/components/MasterDetailLayout.tsx` | Tablet split-view container: left list panel + right detail panel |
| `components/staff/components/MobileDetailView.tsx` | Full-screen slide-in detail view for mobile (replaces modal) |
| `components/staff/components/EmptyDetailState.tsx` | Tablet right panel placeholder when no request selected |

### Modified Files
| File | Changes |
|------|---------|
| `components/staff/types.ts` | Remove `LayoutView` type, add `MobileTab` type, add new component prop interfaces |
| `components/staff/hooks/useStaffFilters.ts` | Remove `layoutView`/`setLayoutView`, add `activeTab`/`setActiveTab` for mobile tabs |
| `components/staff/StaffPortal.tsx` | Restructure to render mobile or tablet layout based on `useResponsiveLayout` |
| `components/staff/components/StaffHeader.tsx` | Compact mobile header (48px), responsive tablet header |
| `components/staff/components/StaffFilters.tsx` | Department chips with scroll-snap, remove layout toggle |
| `components/staff/components/StaffRequestCard.tsx` | Redesigned card: larger room number, status color bar, swipe support, truncated items |
| `components/staff/components/StaffListItem.tsx` | Compact tablet list item with selected state |
| `components/staff/components/OrderDetailModal.tsx` | Rename → `OrderDetail.tsx`. Non-modal detail panel used by both mobile and tablet |

### Unchanged Files
| File | Reason |
|------|--------|
| `components/staff/services/staffService.ts` | No API changes |
| `components/staff/services/staffUtils.ts` | Keep utility functions as-is |
| `components/staff/hooks/useStaffRequests.ts` | No data logic changes |
| `components/staff/hooks/useStaffToasts.ts` | Keep toast system |
| `components/staff/hooks/useStaffChat.ts` | Keep chat logic |
| `components/staff/components/OrderInfo.tsx` | Reused inside detail views |
| `components/staff/components/OrderItemsList.tsx` | Reused inside detail views |

---

## Task 1: Update Types & useStaffFilters

**Files:**
- Modify: `components/staff/types.ts`
- Modify: `components/staff/hooks/useStaffFilters.ts`

- [ ] **Step 1: Update types.ts — remove LayoutView, add MobileTab**

Replace the entire content of `components/staff/types.ts`:

```typescript
import { ServiceRequest, User } from '../../types';

export interface Toast {
    id: string;
    message: string;
    type: 'success' | 'error';
}

export type ViewMode = 'ACTIVE' | 'HISTORY';
export type ServiceTypeFilter = 'ALL' | 'DINING' | 'SPA' | 'POOL' | 'BUTLER' | 'HOUSEKEEPING';
export type MobileTab = 'orders' | 'history' | 'ai-chat';

export interface StaffPortalProps {
    onLogout: () => void;
    user: User;
}
```

- [ ] **Step 2: Update useStaffFilters — remove layoutView, add activeTab**

Replace the entire content of `components/staff/hooks/useStaffFilters.ts`:

```typescript
import { useState, useCallback } from 'react';
import { ViewMode, ServiceTypeFilter, MobileTab } from '../types';

export const useStaffFilters = () => {
    const [viewMode, setViewMode] = useState<ViewMode>('ACTIVE');
    const [serviceTypeFilter, setServiceTypeFilter] = useState<ServiceTypeFilter>('ALL');
    const [activeTab, setActiveTab] = useState<MobileTab>('orders');
    const [newOrderAlert, setNewOrderAlert] = useState(false);

    const handleNewOrderClick = useCallback(() => {
        setNewOrderAlert(false);
        setViewMode('ACTIVE');
        setActiveTab('orders');
    }, []);

    const handleTabChange = useCallback((tab: MobileTab) => {
        setActiveTab(tab);
        if (tab === 'orders') setViewMode('ACTIVE');
        if (tab === 'history') setViewMode('HISTORY');
    }, []);

    return {
        viewMode, setViewMode,
        serviceTypeFilter, setServiceTypeFilter,
        activeTab, handleTabChange,
        newOrderAlert, setNewOrderAlert,
        handleNewOrderClick
    };
};
```

- [ ] **Step 3: Verify build**

Run: `cd /Users/bcmac/Desktop/projects/buggy_app && npx tsc --noEmit 2>&1 | head -30`

Expected: Type errors in `StaffPortal.tsx` and `StaffFilters.tsx` referencing removed `layoutView`/`setLayoutView`/`LayoutView`. This is expected — those files will be updated in later tasks.

- [ ] **Step 4: Commit**

```bash
git add components/staff/types.ts components/staff/hooks/useStaffFilters.ts
git commit -m "refactor(staff): update types — remove LayoutView, add MobileTab and activeTab"
```

---

## Task 2: useResponsiveLayout Hook

**Files:**
- Create: `components/staff/hooks/useResponsiveLayout.ts`

- [ ] **Step 1: Create useResponsiveLayout hook**

Write `components/staff/hooks/useResponsiveLayout.ts`:

```typescript
import { useState, useEffect } from 'react';

const TABLET_BREAKPOINT = 768;

export const useResponsiveLayout = () => {
    const [isMobile, setIsMobile] = useState(() => window.innerWidth < TABLET_BREAKPOINT);

    useEffect(() => {
        const mql = window.matchMedia(`(min-width: ${TABLET_BREAKPOINT}px)`);
        const handler = (e: MediaQueryListEvent) => setIsMobile(!e.matches);
        mql.addEventListener('change', handler);
        setIsMobile(!mql.matches);
        return () => mql.removeEventListener('change', handler);
    }, []);

    return { isMobile, isTablet: !isMobile };
};
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/hooks/useResponsiveLayout.ts
git commit -m "feat(staff): add useResponsiveLayout hook for mobile/tablet detection"
```

---

## Task 3: useSwipeGesture Hook

**Files:**
- Create: `components/staff/hooks/useSwipeGesture.ts`

- [ ] **Step 1: Create useSwipeGesture hook**

Write `components/staff/hooks/useSwipeGesture.ts`:

```typescript
import { useRef, useCallback, RefObject } from 'react';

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
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/hooks/useSwipeGesture.ts
git commit -m "feat(staff): add useSwipeGesture hook for card swipe actions"
```

---

## Task 4: BottomTabBar Component

**Files:**
- Create: `components/staff/components/BottomTabBar.tsx`

- [ ] **Step 1: Create BottomTabBar**

Write `components/staff/components/BottomTabBar.tsx`:

```tsx
import React from 'react';
import { List, Clock, Sparkles } from 'lucide-react';
import { MobileTab } from '../types';

interface BottomTabBarProps {
    activeTab: MobileTab;
    onTabChange: (tab: MobileTab) => void;
    pendingCount: number;
}

const tabs: { key: MobileTab; label: string; Icon: typeof List }[] = [
    { key: 'orders', label: 'Orders', Icon: List },
    { key: 'history', label: 'History', Icon: Clock },
    { key: 'ai-chat', label: 'AI Chat', Icon: Sparkles },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onTabChange, pendingCount }) => {
    return (
        <nav className="fixed bottom-0 left-0 right-0 z-[100] bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
            <div className="flex h-14">
                {tabs.map(({ key, label, Icon }) => {
                    const isActive = activeTab === key;
                    return (
                        <button
                            key={key}
                            onClick={() => onTabChange(key)}
                            className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors relative ${isActive ? 'text-indigo-600' : 'text-gray-400'}`}
                        >
                            <div className="relative">
                                <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
                                {key === 'orders' && pendingCount > 0 && (
                                    <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center px-1">
                                        {pendingCount > 99 ? '99+' : pendingCount}
                                    </span>
                                )}
                            </div>
                            {isActive && <span className="text-[10px] font-bold">{label}</span>}
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/components/BottomTabBar.tsx
git commit -m "feat(staff): add BottomTabBar component for mobile navigation"
```

---

## Task 5: EmptyDetailState Component

**Files:**
- Create: `components/staff/components/EmptyDetailState.tsx`

- [ ] **Step 1: Create EmptyDetailState**

Write `components/staff/components/EmptyDetailState.tsx`:

```tsx
import React from 'react';
import { Inbox, Clock, CheckCircle } from 'lucide-react';

interface EmptyDetailStateProps {
    pendingCount: number;
    confirmedCount: number;
    deptCounts: Record<string, number>;
}

export const EmptyDetailState: React.FC<EmptyDetailStateProps> = ({ pendingCount, confirmedCount, deptCounts }) => {
    return (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <Inbox className="text-gray-200 mb-6" size={64} strokeWidth={1.5} />
            <h3 className="text-lg font-bold text-gray-400 mb-2">Select a request to view details</h3>
            <p className="text-sm text-gray-300 mb-8">Choose an order from the list on the left</p>
            
            <div className="flex gap-4 mb-6">
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-center">
                    <Clock size={20} className="text-amber-500 mx-auto mb-1" />
                    <div className="text-2xl font-black text-amber-700">{pendingCount}</div>
                    <div className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Pending</div>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-xl px-5 py-3 text-center">
                    <CheckCircle size={20} className="text-blue-500 mx-auto mb-1" />
                    <div className="text-2xl font-black text-blue-700">{confirmedCount}</div>
                    <div className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Confirmed</div>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 justify-center">
                {Object.entries(deptCounts).filter(([k, v]) => k !== 'ALL' && v > 0).map(([dept, count]) => (
                    <span key={dept} className="bg-gray-100 text-gray-600 px-3 py-1.5 rounded-lg text-xs font-bold">
                        {dept} <span className="text-gray-400 ml-1">{count}</span>
                    </span>
                ))}
            </div>
        </div>
    );
};
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/components/EmptyDetailState.tsx
git commit -m "feat(staff): add EmptyDetailState for tablet right panel placeholder"
```

---

## Task 6: Redesign StaffHeader

**Files:**
- Modify: `components/staff/components/StaffHeader.tsx`

- [ ] **Step 1: Rewrite StaffHeader with responsive design**

Replace the entire content of `components/staff/components/StaffHeader.tsx`:

```tsx
import React from 'react';
import { User, UserRole } from '../../../types';
import { UserCheck, Eye, Bell, LogOut } from 'lucide-react';

interface StaffHeaderProps {
    user: User;
    onLogout: () => void;
    newOrderAlert: boolean;
    onNewOrderClick: () => void;
    isMobile: boolean;
}

export const StaffHeader: React.FC<StaffHeaderProps> = ({ user, onLogout, newOrderAlert, onNewOrderClick, isMobile }) => {
    const isSupervisor = user.role === UserRole.SUPERVISOR;
    const roleLabel = isSupervisor ? 'Supervisor' : (user.department || 'Staff');
    const RoleIcon = isSupervisor ? Eye : UserCheck;

    if (isMobile) {
        return (
            <header className="bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 px-3 py-2 flex items-center justify-between h-12">
                <div className="flex items-center gap-2 min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-sm border border-white/30 shrink-0 ${isSupervisor ? 'bg-amber-600' : 'bg-indigo-600'}`}>
                        <RoleIcon size={16} strokeWidth={2.5} />
                    </div>
                    <span className="text-sm font-bold text-white truncate">{roleLabel}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    {newOrderAlert && (
                        <button onClick={onNewOrderClick} className="bg-red-500 text-white w-8 h-8 rounded-full flex items-center justify-center shadow-md animate-pulse">
                            <Bell size={16} />
                        </button>
                    )}
                    <button onClick={onLogout} className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white/90 hover:bg-white/25">
                        <LogOut size={16} />
                    </button>
                </div>
            </header>
        );
    }

    // Tablet header
    return (
        <header className="backdrop-blur-md bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 px-4 py-2.5 shadow-lg border-b border-white/20 sticky top-0 z-[100]">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-white shadow-md border border-white/30 ${isSupervisor ? 'bg-amber-600' : 'bg-indigo-600'}`}>
                        <RoleIcon size={18} strokeWidth={2.5} />
                    </div>
                    <div>
                        <h1 className="font-bold text-base text-white">{isSupervisor ? 'Supervisor' : 'Staff Portal'}</h1>
                        <span className="text-[10px] text-white/70 font-bold uppercase tracking-widest">{roleLabel}</span>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    {newOrderAlert && (
                        <button onClick={onNewOrderClick} className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-md animate-pulse">
                            <Bell size={14} /> New Orders!
                        </button>
                    )}
                    <span className="text-sm text-white/80 font-medium">{user.name || user.username}</span>
                    <button onClick={onLogout} className="text-sm font-semibold text-white/90 hover:text-white px-3 py-1.5 rounded-lg hover:bg-white/10 border border-white/20">
                        Logout
                    </button>
                </div>
            </div>
        </header>
    );
};
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/components/StaffHeader.tsx
git commit -m "refactor(staff): redesign StaffHeader — compact mobile (48px), responsive tablet"
```

---

## Task 7: Redesign StaffFilters (Department Chips)

**Files:**
- Modify: `components/staff/components/StaffFilters.tsx`

- [ ] **Step 1: Rewrite StaffFilters — department chips, remove layout toggle**

Replace the entire content of `components/staff/components/StaffFilters.tsx`:

```tsx
import React from 'react';
import { ViewMode, ServiceTypeFilter } from '../types';
import { List, History } from 'lucide-react';

interface StaffFiltersProps {
    viewMode: ViewMode;
    setViewMode: (v: ViewMode) => void;
    serviceTypeFilter: ServiceTypeFilter;
    setServiceTypeFilter: (s: ServiceTypeFilter) => void;
    activeCount: number;
    deptCounts: Record<string, number>;
    showViewToggle?: boolean; // Tablet shows this in left panel
}

const DEPARTMENTS: ServiceTypeFilter[] = ['ALL', 'DINING', 'SPA', 'POOL', 'BUTLER', 'HOUSEKEEPING'];

export const StaffFilters: React.FC<StaffFiltersProps> = ({ viewMode, setViewMode, serviceTypeFilter, setServiceTypeFilter, activeCount, deptCounts, showViewToggle = true }) => {
    return (
        <div className="px-3 py-2 space-y-2">
            {showViewToggle && (
                <div className="flex gap-2 border-b border-gray-200 pb-2">
                    <button onClick={() => setViewMode('ACTIVE')} className={`pb-1.5 px-3 font-bold text-sm flex items-center transition-all ${viewMode === 'ACTIVE' ? 'border-b-2 border-indigo-600 text-indigo-600' : 'text-gray-500'}`}>
                        <List size={16} className="mr-1.5" /> Active
                        {activeCount > 0 && <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full font-black ${viewMode === 'ACTIVE' ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-500'}`}>{activeCount}</span>}
                    </button>
                    <button onClick={() => setViewMode('HISTORY')} className={`pb-1.5 px-3 font-bold text-sm flex items-center transition-all ${viewMode === 'HISTORY' ? 'border-b-2 border-purple-600 text-purple-600' : 'text-gray-500'}`}>
                        <History size={16} className="mr-1.5" /> History
                    </button>
                </div>
            )}
            <div className="flex gap-1.5 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-1">
                {DEPARTMENTS.map(type => (
                    <button
                        key={type}
                        onClick={() => setServiceTypeFilter(type)}
                        className={`snap-start px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all min-h-[44px] shrink-0 ${serviceTypeFilter === type ? 'bg-indigo-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
                    >
                        {type}
                        {deptCounts[type] > 0 && <span className={`ml-1.5 ${serviceTypeFilter === type ? 'text-white/80' : 'text-gray-400'}`}>{deptCounts[type]}</span>}
                    </button>
                ))}
            </div>
        </div>
    );
};
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/components/StaffFilters.tsx
git commit -m "refactor(staff): redesign StaffFilters — scroll-snap chips, remove layout toggle"
```

---

## Task 8: Redesign StaffRequestCard (Mobile Card)

**Files:**
- Modify: `components/staff/components/StaffRequestCard.tsx`

- [ ] **Step 1: Rewrite StaffRequestCard with new design + swipe support**

Replace the entire content of `components/staff/components/StaffRequestCard.tsx`:

```tsx
import React from 'react';
import { ServiceRequest } from '../../../types';
import { Clock, MessageSquare } from 'lucide-react';
import { formatTime, getElapsedTime, isUrgent, getTypeStyle, parseOrderDetails } from '../services/staffUtils';
import { useSwipeGesture } from '../hooks/useSwipeGesture';

interface StaffRequestCardProps {
    req: ServiceRequest;
    viewMode: string;
    unreadCount: number;
    isFlashing: boolean;
    onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
    isActionLoading?: boolean;
    onChat: (room: string, type: string) => void;
    onClick?: () => void;
}

const STATUS_BAR: Record<string, string> = {
    PENDING: 'bg-amber-400',
    CONFIRMED: 'bg-blue-500',
    COMPLETED: 'bg-emerald-500',
};

const MAX_VISIBLE_ITEMS = 2;

export const StaffRequestCard: React.FC<StaffRequestCardProps> = ({ req, viewMode, unreadCount, isFlashing, onAction, isActionLoading, onChat, onClick }) => {
    const { orderItems, orderNote } = parseOrderDetails(req);
    const isUrg = isUrgent(req.timestamp) && viewMode === 'ACTIVE';
    const hiddenCount = Math.max(0, orderItems.length - MAX_VISIBLE_ITEMS);

    const swipeHandlers = useSwipeGesture({
        onSwipeRight: () => {
            if (isActionLoading) return;
            if (req.status === 'PENDING') onAction(req.id, 'CONFIRMED');
            else if (req.status === 'CONFIRMED') onAction(req.id, 'COMPLETED');
        },
        onSwipeLeft: () => {
            if (req.status === 'PENDING' || req.status === 'CONFIRMED') {
                onChat(req.roomNumber, req.type);
            }
        },
    });

    return (
        <div
            onClick={onClick}
            {...swipeHandlers}
            className={`bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-lg transition-all cursor-pointer overflow-hidden ${isFlashing ? 'ring-4 ring-red-500/20' : ''} ${isUrg ? 'border-l-4 border-l-red-500' : ''}`}
        >
            {/* Status color bar */}
            <div className={`h-1.5 ${STATUS_BAR[req.status] || 'bg-gray-300'}`} />

            <div className="p-3 flex flex-col gap-2.5">
                {/* Room + Wait Time row */}
                <div className="flex items-start justify-between">
                    <div>
                        <span className="text-[28px] font-black text-gray-900 leading-none">{req.roomNumber}</span>
                        <span className={`ml-2 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase border tracking-widest ${getTypeStyle(req.type)}`}>{req.type}</span>
                    </div>
                    <div className={`px-2.5 py-1 rounded-xl text-right ${isUrg ? 'bg-red-50' : 'bg-gray-50'}`}>
                        <div className="text-[9px] font-black text-gray-400 uppercase">Wait</div>
                        <div className={`text-sm font-black ${isUrg ? 'text-red-600' : 'text-gray-900'}`}>{getElapsedTime(req.timestamp)}</div>
                    </div>
                </div>

                {/* Items preview */}
                <div className="min-h-[32px]">
                    {orderItems.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                            {orderItems.slice(0, MAX_VISIBLE_ITEMS).map((item, i) => (
                                <span key={i} className="bg-gray-50 text-gray-700 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-gray-100">{item.name}</span>
                            ))}
                            {hiddenCount > 0 && <span className="text-xs font-bold text-gray-400 self-center">+{hiddenCount} more</span>}
                        </div>
                    ) : (
                        <p className="text-sm italic text-gray-300">No items specified</p>
                    )}
                </div>

                {/* Time footer */}
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-gray-400">
                    <Clock size={12} /> {formatTime(req.timestamp)}
                    {viewMode === 'HISTORY' && req.completedAt && <span className="ml-auto text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg font-black">Done {formatTime(req.completedAt)}</span>}
                </div>

                {/* Action buttons */}
                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    {req.status === 'PENDING' && (
                        <button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading} className="flex-1 bg-indigo-600 text-white py-3 rounded-xl text-sm font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none min-h-[48px]">
                            Confirm
                        </button>
                    )}
                    {req.status === 'CONFIRMED' && (
                        <button onClick={() => onAction(req.id, 'COMPLETED')} disabled={isActionLoading} className="flex-1 bg-emerald-600 text-white py-3 rounded-xl text-sm font-black shadow-lg shadow-emerald-100 hover:bg-emerald-700 active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none min-h-[48px]">
                            Complete
                        </button>
                    )}
                    {(req.status === 'PENDING' || req.status === 'CONFIRMED') && (
                        <button onClick={() => onChat(req.roomNumber, req.type)} className={`flex-1 py-3 rounded-xl text-sm font-black border-2 flex items-center justify-center gap-2 active:scale-95 transition-all min-h-[48px] ${unreadCount > 0 ? 'bg-red-50 border-red-500 text-red-600 shadow-lg shadow-red-100' : 'bg-white border-gray-200 text-gray-700 hover:border-indigo-400 hover:text-indigo-600'}`}>
                            <MessageSquare size={18} strokeWidth={2.5} /> {unreadCount > 0 ? `Msg (${unreadCount})` : 'Chat'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/components/StaffRequestCard.tsx
git commit -m "refactor(staff): redesign StaffRequestCard — larger room, status bar, swipe, 48px buttons"
```

---

## Task 9: Redesign StaffListItem (Tablet Left Panel)

**Files:**
- Modify: `components/staff/components/StaffListItem.tsx`

- [ ] **Step 1: Rewrite StaffListItem with selected state**

Replace the entire content of `components/staff/components/StaffListItem.tsx`:

```tsx
import React from 'react';
import { ServiceRequest } from '../../../types';
import { Clock } from 'lucide-react';
import { formatTime, getElapsedTime, isUrgent, getStatusStyle, getTypeStyle, parseOrderDetails } from '../services/staffUtils';

interface StaffListItemProps {
    req: ServiceRequest;
    viewMode: string;
    unreadCount: number;
    isFlashing: boolean;
    isSelected?: boolean;
    onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
    isActionLoading?: boolean;
    onChat: (room: string, type: string) => void;
    onClick?: () => void;
}

export const StaffListItem: React.FC<StaffListItemProps> = ({ req, viewMode, unreadCount, isFlashing, isSelected, onClick }) => {
    const { orderItems } = parseOrderDetails(req);
    const summary = orderItems.length > 0 ? orderItems.map(i => i.name).join(' · ') : (req.details || '—');
    const isUrg = isUrgent(req.timestamp) && viewMode === 'ACTIVE';

    return (
        <div
            onClick={onClick}
            className={`flex items-center gap-3 px-3 py-2.5 cursor-pointer transition-colors border-b border-gray-100 last:border-0 ${isSelected ? 'bg-indigo-50 border-l-[3px] border-l-indigo-600' : 'hover:bg-gray-50'} ${isFlashing ? 'bg-red-50' : ''} ${isUrg && !isSelected ? 'border-l-[3px] border-l-red-500' : ''}`}
        >
            <div className="flex flex-col items-center w-14 shrink-0">
                <span className="text-lg font-black text-gray-900 leading-none">{req.roomNumber}</span>
                <span className={`mt-1 text-[8px] font-black uppercase tracking-widest ${isUrg ? 'text-red-500' : 'text-gray-400'}`}>{getElapsedTime(req.timestamp)}</span>
            </div>

            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${getTypeStyle(req.type)}`}>{req.type}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${getStatusStyle(req.status)}`}>{req.status}</span>
                    {unreadCount > 0 && <span className="bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">{unreadCount}</span>}
                </div>
                <p className="text-xs text-gray-600 truncate">{summary}</p>
            </div>

            <div className="shrink-0 text-[10px] text-gray-400">
                <Clock size={10} className="inline mr-1" />{formatTime(req.timestamp)}
            </div>
        </div>
    );
};
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/components/StaffListItem.tsx
git commit -m "refactor(staff): redesign StaffListItem — compact tablet list with selected state"
```

---

## Task 10: Convert OrderDetailModal → OrderDetail (Non-Modal)

**Files:**
- Modify: `components/staff/components/OrderDetailModal.tsx` (rename to `OrderDetail.tsx`)

- [ ] **Step 1: Create OrderDetail.tsx as a non-modal detail panel**

Write `components/staff/components/OrderDetail.tsx`:

```tsx
import React from 'react';
import { ServiceRequest } from '../../../types';
import { CheckCircle, PackageCheck } from 'lucide-react';
import { OrderInfo } from './OrderInfo';
import { OrderItemsList } from './OrderItemsList';
import ServiceChat from '../../ServiceChat';

interface OrderDetailProps {
    req: ServiceRequest;
    onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
    isActionLoading: boolean;
    layout: 'mobile' | 'tablet';
}

export const OrderDetail: React.FC<OrderDetailProps> = ({ req, onAction, isActionLoading, layout }) => {
    if (layout === 'tablet') {
        return (
            <div className="flex flex-col h-full">
                {/* Top: Order details */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
                    <OrderInfo req={req} />
                    <OrderItemsList req={req} />
                </div>

                {/* Middle: Chat */}
                <div className="h-[45%] min-h-[250px] border-t border-gray-200 flex flex-col">
                    <ServiceChat
                        serviceType={req.type}
                        roomNumber={req.roomNumber}
                        label={`Guest Room ${req.roomNumber}`}
                        autoOpen={true}
                        userRole="staff"
                        hideFloatingButton={true}
                        isOpen={true}
                        inline={true}
                    />
                </div>

                {/* Bottom: Actions */}
                <div className="p-3 bg-white border-t border-gray-100 flex gap-3 shadow-[0_-2px_8px_rgba(0,0,0,0.03)]">
                    {req.status === 'PENDING' && (
                        <button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading} className="flex-1 bg-indigo-600 text-white py-3.5 rounded-xl text-sm font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none">
                            <CheckCircle size={18} /> Confirm Order
                        </button>
                    )}
                    {req.status === 'CONFIRMED' && (
                        <button onClick={() => onAction(req.id, 'COMPLETED')} disabled={isActionLoading} className="flex-1 bg-emerald-600 text-white py-3.5 rounded-xl text-sm font-black shadow-lg shadow-emerald-100 hover:bg-emerald-700 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:pointer-events-none">
                            <PackageCheck size={18} /> Complete Task
                        </button>
                    )}
                </div>
            </div>
        );
    }

    // Mobile layout: full screen with chat collapsible
    return (
        <div className="flex flex-col h-full bg-gray-50">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <OrderInfo req={req} />
                <OrderItemsList req={req} />

                {/* Chat section - collapsible */}
                <ChatSection req={req} />
            </div>

            {/* Sticky action bar */}
            <div className="p-3 bg-white border-t border-gray-100 shadow-[0_-2px_8px_rgba(0,0,0,0.03)]">
                {req.status === 'PENDING' && (
                    <button onClick={() => onAction(req.id, 'CONFIRMED')} disabled={isActionLoading} className="w-full bg-indigo-600 text-white py-4 rounded-xl text-sm font-black shadow-lg shadow-indigo-100 active:scale-95 transition-all flex items-center justify-center gap-2 min-h-[52px] disabled:opacity-50 disabled:pointer-events-none">
                        <CheckCircle size={18} /> Confirm Order
                    </button>
                )}
                {req.status === 'CONFIRMED' && (
                    <button onClick={() => onAction(req.id, 'COMPLETED')} disabled={isActionLoading} className="w-full bg-emerald-600 text-white py-4 rounded-xl text-sm font-black shadow-lg shadow-emerald-100 active:scale-95 transition-all flex items-center justify-center gap-2 min-h-[52px] disabled:opacity-50 disabled:pointer-events-none">
                        <PackageCheck size={18} /> Complete Task
                    </button>
                )}
            </div>
        </div>
    );
};

// Collapsible chat for mobile detail view
const ChatSection: React.FC<{ req: ServiceRequest }> = ({ req }) => {
    const [expanded, setExpanded] = React.useState(true);

    return (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <button onClick={() => setExpanded(!expanded)} className="w-full px-4 py-3 flex items-center justify-between text-sm font-bold text-gray-700 hover:bg-gray-50">
                <span>Chat with Guest</span>
                <span className="text-xs text-gray-400">{expanded ? 'Collapse' : 'Expand'}</span>
            </button>
            {expanded && (
                <div className="h-[300px] border-t border-gray-100">
                    <ServiceChat
                        serviceType={req.type}
                        roomNumber={req.roomNumber}
                        label={`Guest Room ${req.roomNumber}`}
                        autoOpen={true}
                        userRole="staff"
                        hideFloatingButton={true}
                        isOpen={true}
                        inline={true}
                    />
                </div>
            )}
        </div>
    );
};
```

- [ ] **Step 2: Delete the old OrderDetailModal.tsx**

Run: `grep -r "OrderDetailModal" components/staff/` to verify only `StaffPortal.tsx` imports it. Then delete:

```bash
rm components/staff/components/OrderDetailModal.tsx
```

- [ ] **Step 3: Commit**

```bash
git add components/staff/components/OrderDetail.tsx
git add -u components/staff/components/OrderDetailModal.tsx
git commit -m "refactor(staff): replace OrderDetailModal with non-modal OrderDetail component"
```

---

## Task 11: MobileDetailView (Slide-In Screen)

**Files:**
- Create: `components/staff/components/MobileDetailView.tsx`

- [ ] **Step 1: Create MobileDetailView with slide-in transition**

Write `components/staff/components/MobileDetailView.tsx`:

```tsx
import React, { useEffect, useState } from 'react';
import { ServiceRequest } from '../../../types';
import { ArrowLeft } from 'lucide-react';
import { getStatusStyle, getTypeStyle } from '../services/staffUtils';
import { OrderDetail } from './OrderDetail';

interface MobileDetailViewProps {
    req: ServiceRequest;
    onBack: () => void;
    onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
    isActionLoading: boolean;
}

export const MobileDetailView: React.FC<MobileDetailViewProps> = ({ req, onBack, onAction, isActionLoading }) => {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        // Trigger slide-in animation
        requestAnimationFrame(() => setVisible(true));
    }, []);

    const handleBack = () => {
        setVisible(false);
        setTimeout(onBack, 200); // Wait for slide-out animation
    };

    return (
        <div className={`fixed inset-0 z-50 bg-gray-50 flex flex-col transition-transform duration-200 ease-out ${visible ? 'translate-x-0' : 'translate-x-full'}`}>
            {/* Top bar */}
            <div className="flex items-center gap-3 px-3 py-2 bg-white border-b border-gray-200 h-12 shrink-0">
                <button onClick={handleBack} className="w-10 h-10 flex items-center justify-center rounded-xl hover:bg-gray-100 active:scale-90 transition-all -ml-1">
                    <ArrowLeft size={22} />
                </button>
                <span className="text-lg font-black text-gray-900">Room {req.roomNumber}</span>
                <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase border tracking-widest ${getTypeStyle(req.type)}`}>{req.type}</span>
                <span className={`px-2 py-0.5 rounded-lg text-[9px] font-bold border ${getStatusStyle(req.status)}`}>{req.status}</span>
            </div>

            {/* Detail content */}
            <div className="flex-1 min-h-0">
                <OrderDetail req={req} onAction={onAction} isActionLoading={isActionLoading} layout="mobile" />
            </div>
        </div>
    );
};
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/components/MobileDetailView.tsx
git commit -m "feat(staff): add MobileDetailView with slide-in transition"
```

---

## Task 12: MasterDetailLayout (Tablet Split View)

**Files:**
- Create: `components/staff/components/MasterDetailLayout.tsx`

- [ ] **Step 1: Create MasterDetailLayout**

Write `components/staff/components/MasterDetailLayout.tsx`:

```tsx
import React from 'react';
import { ServiceRequest } from '../../../types';
import { ViewMode, ServiceTypeFilter } from '../types';
import { StaffFilters } from './StaffFilters';
import { StaffListItem } from './StaffListItem';
import { OrderDetail } from './OrderDetail';
import { EmptyDetailState } from './EmptyDetailState';
import { ShieldCheck } from 'lucide-react';

interface MasterDetailLayoutProps {
    filteredRequests: ServiceRequest[];
    selectedRequest: ServiceRequest | null;
    onSelectRequest: (req: ServiceRequest) => void;
    viewMode: ViewMode;
    setViewMode: (v: ViewMode) => void;
    serviceTypeFilter: ServiceTypeFilter;
    setServiceTypeFilter: (s: ServiceTypeFilter) => void;
    activeCount: number;
    deptCounts: Record<string, number>;
    unreadCounts: Record<string, number>;
    flashingChats: Set<string>;
    onAction: (id: string, status: 'CONFIRMED' | 'COMPLETED') => Promise<void>;
    isActionLoading: boolean;
    onChat: (room: string, type: string) => void;
    pendingCount: number;
    confirmedCount: number;
}

export const MasterDetailLayout: React.FC<MasterDetailLayoutProps> = ({
    filteredRequests, selectedRequest, onSelectRequest,
    viewMode, setViewMode, serviceTypeFilter, setServiceTypeFilter,
    activeCount, deptCounts, unreadCounts, flashingChats,
    onAction, isActionLoading, onChat, pendingCount, confirmedCount
}) => {
    return (
        <div className="flex flex-1 min-h-0 overflow-hidden">
            {/* Left Panel: List */}
            <div className="w-[40%] max-w-[480px] border-r border-gray-200 bg-white flex flex-col h-full">
                <StaffFilters
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    serviceTypeFilter={serviceTypeFilter}
                    setServiceTypeFilter={setServiceTypeFilter}
                    activeCount={activeCount}
                    deptCounts={deptCounts}
                    showViewToggle={true}
                />
                <div className="flex-1 overflow-y-auto">
                    {filteredRequests.length === 0 ? (
                        <div className="py-16 text-center">
                            <ShieldCheck className="mx-auto text-gray-200 mb-4" size={48} />
                            <p className="text-sm font-bold text-gray-400">No requests found</p>
                        </div>
                    ) : (
                        filteredRequests.map(req => {
                            const chatKey = `${req.roomNumber}_${req.type}`;
                            return (
                                <StaffListItem
                                    key={req.id}
                                    req={req}
                                    viewMode={viewMode}
                                    unreadCount={unreadCounts[chatKey] || 0}
                                    isFlashing={flashingChats.has(chatKey)}
                                    isSelected={selectedRequest?.id === req.id}
                                    onAction={onAction}
                                    isActionLoading={isActionLoading}
                                    onChat={onChat}
                                    onClick={() => onSelectRequest(req)}
                                />
                            );
                        })
                    )}
                </div>
            </div>

            {/* Right Panel: Detail */}
            <div className="flex-1 bg-gray-50 flex flex-col h-full">
                {selectedRequest ? (
                    <OrderDetail
                        req={selectedRequest}
                        onAction={onAction}
                        isActionLoading={isActionLoading}
                        layout="tablet"
                    />
                ) : (
                    <EmptyDetailState
                        pendingCount={pendingCount}
                        confirmedCount={confirmedCount}
                        deptCounts={deptCounts}
                    />
                )}
            </div>
        </div>
    );
};
```

- [ ] **Step 2: Commit**

```bash
git add components/staff/components/MasterDetailLayout.tsx
git commit -m "feat(staff): add MasterDetailLayout for tablet split view"
```

---

## Task 13: Rewrite StaffPortal (Main Container)

**Files:**
- Modify: `components/staff/StaffPortal.tsx`
- Modify: `components/staff/index.ts`

- [ ] **Step 1: Rewrite StaffPortal with responsive layout switching**

Replace the entire content of `components/staff/StaffPortal.tsx`:

```tsx
import React, { useMemo, useState } from 'react';
import { UserRole, ServiceRequest } from '../../types';
import ServiceChat from '../ServiceChat';
import ConciergeChat from '../ConciergeChat';
import { StaffPortalProps } from './types';
import { useStaffToasts } from './hooks/useStaffToasts';
import { useStaffFilters } from './hooks/useStaffFilters';
import { useStaffRequests } from './hooks/useStaffRequests';
import { useStaffChat } from './hooks/useStaffChat';
import { useResponsiveLayout } from './hooks/useResponsiveLayout';
import { staffService } from './services/staffService';
import { StaffHeader } from './components/StaffHeader';
import { StaffFilters } from './components/StaffFilters';
import { StaffRequestCard } from './components/StaffRequestCard';
import { StaffToast } from './components/StaffToast';
import { BottomTabBar } from './components/BottomTabBar';
import { MasterDetailLayout } from './components/MasterDetailLayout';
import { MobileDetailView } from './components/MobileDetailView';
import { ShieldCheck } from 'lucide-react';

export const StaffPortal: React.FC<StaffPortalProps> = ({ onLogout, user }) => {
    const { toasts, showToast, removeToast } = useStaffToasts();
    const { viewMode, setViewMode, serviceTypeFilter, setServiceTypeFilter, activeTab, handleTabChange, newOrderAlert, setNewOrderAlert, handleNewOrderClick } = useStaffFilters();
    const { requests, handleAction, isActionLoading } = useStaffRequests(user, showToast, setNewOrderAlert);
    const { activeChatRequest, setActiveChatRequest, unreadCounts, flashingChats } = useStaffChat(requests);
    const { isMobile } = useResponsiveLayout();
    const [selectedOrder, setSelectedOrder] = useState<ServiceRequest | null>(null);

    const handleLogout = async () => {
        if (user.id && (user.role === UserRole.STAFF || user.role === UserRole.SUPERVISOR)) {
            try { await staffService.setOffline(user.id); } catch (e) { console.error(e); }
        }
        onLogout();
    };

    const filteredRequests = useMemo(() => {
        return requests.filter(req => {
            if (req.type === 'BUGGY') return false;
            if (user.role !== UserRole.SUPERVISOR && user.department && user.department !== 'All' && req.type !== user.department.toUpperCase()) return false;
            if (serviceTypeFilter !== 'ALL' && req.type !== serviceTypeFilter) return false;
            return viewMode === 'ACTIVE' ? (req.status === 'PENDING' || req.status === 'CONFIRMED') : req.status === 'COMPLETED';
        }).sort((a, b) => {
            if (viewMode !== 'ACTIVE') return b.timestamp - a.timestamp;
            if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
            if (b.status === 'PENDING' && a.status !== 'PENDING') return 1;
            return b.timestamp - a.timestamp;
        });
    }, [requests, user, serviceTypeFilter, viewMode]);

    const { activeCount, pendingCount, confirmedCount, deptCounts } = useMemo(() => {
        let active = 0, pending = 0, confirmed = 0;
        const depts: Record<string, number> = { ALL: 0, DINING: 0, SPA: 0, POOL: 0, BUTLER: 0, HOUSEKEEPING: 0 };
        requests.forEach(r => {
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
    }, [requests, viewMode]);

    const handleChat = (room: string, type: string) => setActiveChatRequest({ roomNumber: room, type });

    // ========================
    // TABLET LAYOUT
    // ========================
    if (!isMobile) {
        return (
            <div className="h-screen flex flex-col bg-gray-50">
                <StaffToast toasts={toasts} onRemove={removeToast} />
                <StaffHeader user={user} onLogout={handleLogout} newOrderAlert={newOrderAlert} onNewOrderClick={handleNewOrderClick} isMobile={false} />
                <MasterDetailLayout
                    filteredRequests={filteredRequests}
                    selectedRequest={selectedOrder}
                    onSelectRequest={setSelectedOrder}
                    viewMode={viewMode}
                    setViewMode={setViewMode}
                    serviceTypeFilter={serviceTypeFilter}
                    setServiceTypeFilter={setServiceTypeFilter}
                    activeCount={activeCount}
                    deptCounts={deptCounts}
                    unreadCounts={unreadCounts}
                    flashingChats={flashingChats}
                    onAction={handleAction}
                    isActionLoading={isActionLoading}
                    onChat={handleChat}
                    pendingCount={pendingCount}
                    confirmedCount={confirmedCount}
                />
            </div>
        );
    }

    // ========================
    // MOBILE LAYOUT
    // ========================
    return (
        <div className="min-h-screen bg-gray-50 flex flex-col pb-14">
            <StaffToast toasts={toasts} onRemove={removeToast} />
            <StaffHeader user={user} onLogout={handleLogout} newOrderAlert={newOrderAlert} onNewOrderClick={handleNewOrderClick} isMobile={true} />

            {/* Orders / History tab content */}
            {(activeTab === 'orders' || activeTab === 'history') && (
                <>
                    <StaffFilters
                        viewMode={viewMode}
                        setViewMode={setViewMode}
                        serviceTypeFilter={serviceTypeFilter}
                        setServiceTypeFilter={setServiceTypeFilter}
                        activeCount={activeCount}
                        deptCounts={deptCounts}
                        showViewToggle={false}
                    />
                    <div className="p-2 flex-1 space-y-2">
                        {filteredRequests.length === 0 ? (
                            <div className="py-24 text-center">
                                <ShieldCheck className="mx-auto text-gray-200 mb-6" size={64} />
                                <h3 className="font-bold text-gray-400 text-lg uppercase tracking-widest">No requests found</h3>
                            </div>
                        ) : (
                            filteredRequests.map(req => {
                                const chatKey = `${req.roomNumber}_${req.type}`;
                                return (
                                    <StaffRequestCard
                                        key={req.id}
                                        req={req}
                                        viewMode={viewMode}
                                        unreadCount={unreadCounts[chatKey] || 0}
                                        isFlashing={flashingChats.has(chatKey)}
                                        onAction={handleAction}
                                        isActionLoading={isActionLoading}
                                        onChat={handleChat}
                                        onClick={() => setSelectedOrder(req)}
                                    />
                                );
                            })
                        )}
                    </div>
                </>
            )}

            {/* AI Chat tab content */}
            {activeTab === 'ai-chat' && (
                <div className="flex-1 flex flex-col">
                    <ConciergeChat onClose={() => handleTabChange('orders')} mode="staff" />
                </div>
            )}

            {/* Mobile Detail View (slide-in) */}
            {selectedOrder && (
                <MobileDetailView
                    req={selectedOrder}
                    onBack={() => setSelectedOrder(null)}
                    onAction={handleAction}
                    isActionLoading={isActionLoading}
                />
            )}

            {/* Service Chat overlay (from card chat button) */}
            {activeChatRequest && !selectedOrder && (
                <ServiceChat serviceType={activeChatRequest.type} roomNumber={activeChatRequest.roomNumber} label={`Room ${activeChatRequest.roomNumber}`} autoOpen={true} userRole="staff" onClose={() => setActiveChatRequest(null)} />
            )}

            <BottomTabBar activeTab={activeTab} onTabChange={handleTabChange} pendingCount={pendingCount} />
        </div>
    );
};
```

- [ ] **Step 2: Update index.ts exports**

The `components/staff/index.ts` currently exports `StaffPortal` and `types` — no changes needed since exports are the same.

- [ ] **Step 3: Verify build**

Run: `cd /Users/bcmac/Desktop/projects/buggy_app && npx tsc --noEmit 2>&1 | head -30`

Expected: Clean build with no errors.

- [ ] **Step 4: Manual smoke test**

Run: `npm run dev`

Test on mobile viewport (375px):
1. Bottom tab bar shows 3 tabs (Orders, History, AI Chat)
2. Cards display with large room number, status color bar, 48px action buttons
3. Tap card → slide-in detail view with chat section
4. Swipe right on card → triggers Confirm/Complete
5. Swipe left on card → opens Chat
6. AI Chat tab opens ConciergeChat

Test on tablet viewport (768px+):
1. Master-detail layout: left list, right detail
2. Click item in list → detail + chat appear on right
3. No bottom tab bar visible
4. Department chips filter works
5. Active/History toggle in left panel

- [ ] **Step 5: Commit**

```bash
git add components/staff/StaffPortal.tsx
git commit -m "feat(staff): rewrite StaffPortal — mobile bottom tabs + tablet master-detail layout"
```

---

## Task 14: Cleanup Old References

**Files:**
- Verify no remaining references to removed code

- [ ] **Step 1: Search for stale references**

Run these checks:

```bash
grep -r "OrderDetailModal" components/staff/
grep -r "layoutView" components/staff/
grep -r "LayoutView" components/staff/
grep -r "setLayoutView" components/staff/
grep -r "LayoutGrid\|LayoutList" components/staff/
```

Expected: All return empty (no matches). If any matches found, update those files to remove the references.

- [ ] **Step 2: Final build verify**

Run: `cd /Users/bcmac/Desktop/projects/buggy_app && npx tsc --noEmit`

Expected: Clean build, zero errors.

- [ ] **Step 3: Commit cleanup if needed**

```bash
git add -u components/staff/
git commit -m "chore(staff): cleanup stale references from UX redesign"
```

---

## Summary

| Task | Component | Type |
|------|-----------|------|
| 1 | Types + useStaffFilters | Modify |
| 2 | useResponsiveLayout | Create |
| 3 | useSwipeGesture | Create |
| 4 | BottomTabBar | Create |
| 5 | EmptyDetailState | Create |
| 6 | StaffHeader | Modify |
| 7 | StaffFilters | Modify |
| 8 | StaffRequestCard | Modify |
| 9 | StaffListItem | Modify |
| 10 | OrderDetail (replaces Modal) | Create + Delete |
| 11 | MobileDetailView | Create |
| 12 | MasterDetailLayout | Create |
| 13 | StaffPortal (main container) | Modify |
| 14 | Cleanup old references | Verify |
