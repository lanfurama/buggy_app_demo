# Admin Route-Based Module Loading — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Chuyển admin module từ tab-state switching sang React Router nested routes với lazy loading per-route.

**Architecture:** AdminShell trở thành layout route render header + tabs + `<Outlet />`. Mỗi tab là child route với `lazy()`. Data truyền qua `useOutletContext()`. AdminOnly tabs được guard bằng wrapper component redirect về `/admin/locations`.

**Tech Stack:** React Router 6 (đã có), React.lazy, Suspense, useOutletContext

---

### Task 1: Thêm route path mapping vào constants.ts

**Files:**
- Modify: `components/admin/constants.ts`

- [ ] **Step 1: Thêm TAB_ROUTES mapping**

Thêm mapping từ TabType sang URL path và ngược lại:

```typescript
export type TabType = 'LOCATIONS' | 'MENU' | 'EVENTS' | 'PROMOS' | 'USERS' | 'GUESTS' | 'ROOMS' | 'HISTORY' | 'FLEET' | 'VEHICLES' | 'RESORT_UI' | 'CHATBOT';

export const POLL_INTERVAL_MS = 30000;

export const TAB_ROUTES: Record<TabType, string> = {
    LOCATIONS: 'locations',
    MENU: 'menu',
    EVENTS: 'events',
    PROMOS: 'promos',
    USERS: 'users',
    GUESTS: 'guests',
    ROOMS: 'rooms',
    HISTORY: 'history',
    FLEET: 'fleet',
    VEHICLES: 'vehicles',
    RESORT_UI: 'resort-ui',
    CHATBOT: 'chatbot',
};

export const ROUTE_TO_TAB: Record<string, TabType> = Object.fromEntries(
    Object.entries(TAB_ROUTES).map(([tab, route]) => [route, tab as TabType])
) as Record<string, TabType>;

export const ADMIN_ONLY_TABS: TabType[] = ['USERS', 'VEHICLES', 'RESORT_UI', 'CHATBOT'];

export const DEFAULT_ADMIN_ROUTE = 'locations';
```

- [ ] **Step 2: Verify TypeCheck**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No new errors

- [ ] **Step 3: Commit**

```bash
git add components/admin/constants.ts
git commit -m "feat(admin): add route path mapping constants"
```

---

### Task 2: Tạo AdminOutletContext type và AdminRouteGuard component

**Files:**
- Create: `components/admin/AdminRouteGuard.tsx`
- Modify: `components/admin/constants.ts` (thêm export context type)

- [ ] **Step 1: Định nghĩa AdminOutletContext type**

Thêm vào cuối `components/admin/constants.ts`:

```typescript
import { User } from '../../types';

export interface AdminOutletContext {
    user: User;
    data: {
        locations: any[];
        menu: any[];
        events: any[];
        promotions: any[];
        users: User[];
        roomTypes: any[];
        rooms: any[];
        serviceHistory: any[];
        rides: any[];
    };
    refreshData: (type: string) => Promise<void>;
    setData: React.Dispatch<React.SetStateAction<any>>;
    guardedDelete: (id: string, type: string, afterRefresh?: () => void) => void;
    onLogout: () => void;
}
```

Note: Dùng `any[]` để match type hiện tại từ `useAdminData`. Không refactor type system lần này.

- [ ] **Step 2: Tạo AdminRouteGuard**

Tạo `components/admin/AdminRouteGuard.tsx`:

```tsx
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { UserRole } from '../../types';
import { ADMIN_ONLY_TABS, ROUTE_TO_TAB, DEFAULT_ADMIN_ROUTE } from './constants';

interface AdminRouteGuardProps {
    userRole: UserRole;
    children: React.ReactNode;
}

export const AdminRouteGuard: React.FC<AdminRouteGuardProps> = ({ userRole, children }) => {
    const location = useLocation();
    const segments = location.pathname.split('/');
    const routeSegment = segments[segments.length - 1];
    const tabType = ROUTE_TO_TAB[routeSegment];

    if (tabType && ADMIN_ONLY_TABS.includes(tabType) && userRole !== UserRole.ADMIN) {
        return <Navigate to={`/admin/${DEFAULT_ADMIN_ROUTE}`} replace />;
    }

    return <>{children}</>;
};
```

- [ ] **Step 3: Verify TypeCheck**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No new errors

- [ ] **Step 4: Commit**

```bash
git add components/admin/constants.ts components/admin/AdminRouteGuard.tsx
git commit -m "feat(admin): add outlet context type and route guard component"
```

---

### Task 3: Refactor AdminTabs sang NavLink

**Files:**
- Modify: `components/admin/AdminTabs.tsx`

- [ ] **Step 1: Đổi AdminTabs dùng NavLink thay vì onClick**

Thay toàn bộ nội dung `AdminTabs.tsx`:

```tsx
import React, { useRef, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
    MapPin, Utensils, Calendar, Tag, Users, UserCheck,
    Home, History, Car, Truck, Settings, Bot
} from 'lucide-react';
import { TabType, TAB_ROUTES } from './constants';
import { UserRole } from '../../types';
import { useTranslation } from '../../contexts/LanguageContext';

interface AdminTabsProps {
    userRole: UserRole;
}

interface TabConfig {
    id: TabType;
    labelKey: string;
    icon: React.ElementType;
    adminOnly?: boolean;
}

const TABS: TabConfig[] = [
    { id: 'LOCATIONS', labelKey: 'admin_tab_locations', icon: MapPin },
    { id: 'MENU', labelKey: 'admin_tab_menu', icon: Utensils },
    { id: 'EVENTS', labelKey: 'admin_tab_events', icon: Calendar },
    { id: 'PROMOS', labelKey: 'admin_tab_promos', icon: Tag },
    { id: 'USERS', labelKey: 'admin_tab_staff', icon: Users, adminOnly: true },
    { id: 'GUESTS', labelKey: 'admin_tab_guests', icon: UserCheck },
    { id: 'ROOMS', labelKey: 'admin_tab_rooms', icon: Home },
    { id: 'HISTORY', labelKey: 'admin_tab_history', icon: History },
    { id: 'FLEET', labelKey: 'admin_tab_fleet', icon: Car },
    { id: 'VEHICLES', labelKey: 'buggy', icon: Truck, adminOnly: true },
    { id: 'RESORT_UI', labelKey: 'admin_tab_resort_ui', icon: Settings, adminOnly: true },
    { id: 'CHATBOT', labelKey: 'admin_tab_chatbot', icon: Bot, adminOnly: true },
];

export const AdminTabs: React.FC<AdminTabsProps> = ({ userRole }) => {
    const { t } = useTranslation();
    const scrollRef = useRef<HTMLDivElement>(null);
    const location = useLocation();
    const visibleTabs = TABS.filter(tab => !tab.adminOnly || userRole === UserRole.ADMIN);

    // Auto-scroll active tab into view on mobile
    useEffect(() => {
        if (!scrollRef.current) return;
        const activeBtn = scrollRef.current.querySelector('[data-active="true"]') as HTMLElement;
        if (activeBtn) {
            activeBtn.scrollIntoView({ inline: 'center', behavior: 'smooth', block: 'nearest' });
        }
    }, [location.pathname]);

    return (
        <div ref={scrollRef} className="bg-white border-b border-emerald-100 admin-tabs-scroll flex-shrink-0 sticky top-[57px] z-40 shadow-sm">
            <nav className="flex px-2 min-w-max">
                {visibleTabs.map((tab) => {
                    const Icon = tab.icon;
                    const to = `/admin/${TAB_ROUTES[tab.id]}`;
                    return (
                        <NavLink
                            key={tab.id}
                            to={to}
                            className={({ isActive }) =>
                                `flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2.5 sm:py-4 text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all border-b-2 whitespace-nowrap group ${
                                    isActive
                                        ? 'text-emerald-700 border-emerald-600 bg-emerald-50/30'
                                        : 'text-gray-400 border-transparent hover:text-gray-600 hover:bg-gray-50'
                                }`
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    <span data-active={isActive}>
                                        <Icon size={16} className={`transition-transform flex-shrink-0 ${isActive ? 'scale-110 text-emerald-600' : 'group-hover:scale-110'}`} />
                                    </span>
                                    <span className="hidden sm:inline">{t(tab.labelKey)}</span>
                                    <span className="sm:hidden text-[9px] leading-tight text-center max-w-[40px] truncate">{t(tab.labelKey)}</span>
                                </>
                            )}
                        </NavLink>
                    );
                })}
            </nav>
        </div>
    );
};
```

Key changes:
- Bỏ `currentTab` và `onTabChange` props
- Thêm `NavLink` với `to={/admin/${TAB_ROUTES[tab.id]}}`
- Active state dùng NavLink `isActive` callback
- Auto-scroll dùng `location.pathname` dependency thay vì `currentTab`
- `data-active` đặt trên span bọc Icon để auto-scroll vẫn tìm được

- [ ] **Step 2: Verify TypeCheck**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: Errors ở AdminShell.tsx vì props cũ — sẽ fix ở Task 4

- [ ] **Step 3: Commit**

```bash
git add components/admin/AdminTabs.tsx
git commit -m "feat(admin): convert AdminTabs from onClick to NavLink routing"
```

---

### Task 4: Refactor AdminHeader bỏ tab prop

**Files:**
- Modify: `components/admin/AdminHeader.tsx`

- [ ] **Step 1: Đổi AdminHeader dùng useLocation thay vì tab prop**

Thay đổi trong `AdminHeader.tsx`:

1. Bỏ `tab: TabType` khỏi props interface
2. Đổi `onNavigate` thành dùng `useNavigate`
3. Tính tab label từ URL path

```tsx
import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LogOut, User as UserIcon, Volume2, VolumeX, Shield, Car, Menu, X } from 'lucide-react';
import { User, UserRole } from '../../types';
import { ROUTE_TO_TAB } from './constants';
import { useTranslation } from '../../contexts/LanguageContext';

interface AdminHeaderProps {
    user: User;
    onLogout: () => void;
    rides: any[];
    users: User[];
    soundEnabled: boolean;
    onSoundToggle: (enabled: boolean) => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
    user,
    onLogout,
    rides,
    users,
    soundEnabled,
    onSoundToggle,
}) => {
    const { language, setLanguage, t } = useTranslation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();

    // Derive current tab label from URL
    const routeSegment = location.pathname.split('/').pop() || '';
    const currentTab = ROUTE_TO_TAB[routeSegment];
    const tabLabel = currentTab ? currentTab.replace('_', ' ') : '';

    const activeRidesCount = rides?.filter(r => ['PENDING', 'ASSIGNED', 'ARRIVING', 'ON_TRIP'].includes(r.status)).length || 0;

    return (
        <>
            <header className="bg-white/80 backdrop-blur-md border-b border-emerald-100 px-4 py-3 flex items-center justify-between sticky top-0 z-50 shadow-sm">
                {/* Left: Logo + Title */}
                <div className="flex items-center gap-3 min-w-0">
                    <div className="bg-gradient-to-br from-emerald-600 to-teal-700 p-2 rounded-xl shadow-lg shadow-emerald-200/50 cursor-pointer group transition-all hover:scale-105 active:scale-95 flex-shrink-0" onClick={() => navigate('/admin/fleet')}>
                        <Shield className="text-white w-5 h-5 group-hover:rotate-12 transition-transform" />
                    </div>
                    <div className="min-w-0">
                        <h1 className="font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-800 to-teal-700 text-base leading-tight tracking-tight uppercase">{t('admin_portal')}</h1>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-emerald-100 whitespace-nowrap">{tabLabel}</span>
                            {activeRidesCount > 0 && (
                                <span className="flex items-center gap-1 text-[10px] font-bold text-orange-600 bg-orange-50 px-1.5 py-0.5 rounded uppercase tracking-wider border border-orange-100 whitespace-nowrap">
                                    <Car size={10} /> {activeRidesCount} Active
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                {/* ... rest of header JSX stays exactly the same ... */}
```

Phần JSX còn lại (desktop controls, mobile controls, mobile dropdown) giữ nguyên 100% — chỉ bỏ references tới `onNavigate` prop (đã thay bằng `navigate('/admin/fleet')` inline).

- [ ] **Step 2: Verify TypeCheck**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: Errors ở AdminShell vì vẫn pass props cũ — fix ở Task 5

- [ ] **Step 3: Commit**

```bash
git add components/admin/AdminHeader.tsx
git commit -m "feat(admin): derive header tab label from URL instead of prop"
```

---

### Task 5: Refactor AdminShell thành layout route với Outlet

**Files:**
- Modify: `components/admin/AdminShell.tsx`

Đây là task chính — biến AdminShell từ tab-switcher thành layout component.

- [ ] **Step 1: Rewrite AdminShell**

```tsx
import React, { Suspense, useMemo, useCallback, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { User } from '../../types';
import { DataLoader } from '../DataLoader';
import Loading from '../Loading';
import { useAdminData } from '../../hooks/useAdminData';
import { useAdminCRUD } from '../../hooks/useAdminCRUD';
import { AdminHeader } from './AdminHeader';
import { AdminTabs } from './AdminTabs';
import { POLL_INTERVAL_MS, ROUTE_TO_TAB, AdminOutletContext } from './constants';
import { SuperAdminProvider, useSuperAdminAuth } from '../../contexts/SuperAdminContext';

interface AdminShellProps {
    onLogout: () => void;
    user: User;
}

const AdminShellInner: React.FC<AdminShellProps> = ({ onLogout, user }) => {
    const { data, isLoading, refreshData, setData } = useAdminData();
    const { handleDelete } = useAdminCRUD();
    const { requireSuperAdmin } = useSuperAdminAuth();
    const location = useLocation();

    const guardedDelete = useCallback((id: string, type: Parameters<typeof handleDelete>[1], afterRefresh?: () => void) =>
        requireSuperAdmin(async () => {
            await handleDelete(id, type);
            if (afterRefresh) afterRefresh();
        }), [requireSuperAdmin, handleDelete]);

    const [soundEnabled, setSoundEnabled] = React.useState(() => localStorage.getItem('admin_sound_enabled') !== 'false');

    // Derive current tab from URL for polling
    const routeSegment = location.pathname.split('/').pop() || '';
    const currentTab = ROUTE_TO_TAB[routeSegment];

    const refreshDataRef = useRef(refreshData);
    refreshDataRef.current = refreshData;
    useEffect(() => {
        if (currentTab !== 'HISTORY' && currentTab !== 'FLEET' && currentTab !== 'VEHICLES') return;
        const id = setInterval(() => {
            if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
                if (currentTab === 'HISTORY') refreshDataRef.current('serviceHistory');
                if (currentTab === 'FLEET') refreshDataRef.current('rides');
            }
        }, POLL_INTERVAL_MS);
        return () => clearInterval(id);
    }, [currentTab]);

    // Determine content padding based on current route
    const isChatbot = currentTab === 'CHATBOT';

    const outletContext: AdminOutletContext = useMemo(() => ({
        user,
        data,
        refreshData,
        setData,
        guardedDelete,
        onLogout,
    }), [user, data, refreshData, setData, guardedDelete, onLogout]);

    return (
        <DataLoader isLoading={isLoading} fullScreen message="Loading...">
            <div className="min-h-screen bg-gradient-to-br from-gray-50 via-emerald-50/30 to-teal-50/30 flex flex-col font-sans">
                <AdminHeader user={user} onLogout={onLogout} rides={data.rides} users={data.users} soundEnabled={soundEnabled} onSoundToggle={setSoundEnabled} />
                <AdminTabs userRole={user.role} />
                <div className={`flex-1 overflow-auto transition-all duration-300 ${isChatbot ? 'p-2 md:p-4' : 'p-4 md:p-6 lg:p-8'}`}>
                    <Suspense fallback={<Loading size="md" message="Loading..." />}>
                        <Outlet context={outletContext} />
                    </Suspense>
                </div>
            </div>
        </DataLoader>
    );
};

export const AdminShell: React.FC<AdminShellProps> = (props) => (
    <SuperAdminProvider>
        <AdminShellInner {...props} />
    </SuperAdminProvider>
);
```

Key changes:
- Bỏ tất cả tab imports (LocationsTab, MenuTab, ...)
- Bỏ `useState<TabType>`, `renderTab()`, `historyFilterType/Date` state
- Thêm `<Outlet context={outletContext} />`
- Bọc Outlet trong `<Suspense>`
- Derive `currentTab` từ `useLocation()` cho polling logic
- AdminHeader bỏ `tab` và `onNavigate` props
- AdminTabs bỏ `currentTab` và `onTabChange` props

Note: `historyFilterType` và `historyFilterDate` state sẽ move vào HistoryTab component — tab tự quản lý state riêng.

- [ ] **Step 2: Verify TypeCheck**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: Errors ở App.tsx vì route structure chưa đổi — fix ở Task 7

- [ ] **Step 3: Commit**

```bash
git add components/admin/AdminShell.tsx
git commit -m "feat(admin): convert AdminShell to layout route with Outlet"
```

---

### Task 6: Move historyFilterType/Date state vào HistoryTab

**Files:**
- Modify: `components/admin/tabs/History/HistoryTab.tsx`

- [ ] **Step 1: Kiểm tra HistoryTab props hiện tại**

Đọc `components/admin/tabs/History/HistoryTab.tsx` để xem props interface và cách dùng `historyFilterType`/`historyFilterDate`.

- [ ] **Step 2: Chuyển filter state vào HistoryTab**

HistoryTab hiện nhận `historyFilterType`, `setHistoryFilterType`, `historyFilterDate`, `setHistoryFilterDate` qua props. Chuyển thành internal state:

Trong HistoryTab component, thêm:
```tsx
const [historyFilterType, setHistoryFilterType] = useState('ALL');
const [historyFilterDate, setHistoryFilterDate] = useState('');
```

Và bỏ 4 props đó khỏi props interface.

HistoryTab sẽ lấy `serviceHistory` và `onRefresh` từ `useOutletContext<AdminOutletContext>()` thay vì props:

```tsx
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';

// Inside component:
const { data, refreshData } = useOutletContext<AdminOutletContext>();
const serviceHistory = data.serviceHistory;
const onRefresh = () => refreshData('serviceHistory');
```

- [ ] **Step 3: Verify TypeCheck**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`

- [ ] **Step 4: Commit**

```bash
git add components/admin/tabs/History/HistoryTab.tsx
git commit -m "refactor(admin): move history filter state into HistoryTab component"
```

---

### Task 7: Migrate tất cả Tab components sang useOutletContext

**Files:**
- Modify: Tất cả 12 tab components

Mỗi tab component cần:
1. Import `useOutletContext` từ `react-router-dom`
2. Import `AdminOutletContext` từ `../../constants`
3. Lấy data cần thiết từ context thay vì props
4. Bỏ/giảm props interface

- [ ] **Step 1: Migrate LocationsTab**

```tsx
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';

export const LocationsTab: React.FC = () => {
    const { data, refreshData } = useOutletContext<AdminOutletContext>();
    // locations = data.locations, onRefresh = () => refreshData('locations')
    // ... rest of component logic unchanged
};
```

- [ ] **Step 2: Migrate MenuTab**

```tsx
const { data, refreshData, guardedDelete } = useOutletContext<AdminOutletContext>();
// menu = data.menu
// onRefresh = () => refreshData('menu')
// onDelete = (id) => guardedDelete(id, 'MENU_ITEM', () => refreshData('menu'))
```

- [ ] **Step 3: Migrate EventsTab**

```tsx
const { data, refreshData, setData } = useOutletContext<AdminOutletContext>();
// events = data.events
// onRefresh = () => refreshData('events')
// setEvents = (e) => setData(prev => ({ ...prev, events: e }))
```

- [ ] **Step 4: Migrate PromosTab**

```tsx
const { data, refreshData, setData, guardedDelete } = useOutletContext<AdminOutletContext>();
// promotions = data.promotions
// onRefresh = () => refreshData('promotions')
// setPromotions = (p) => setData(prev => ({ ...prev, promotions: p }))
// onDelete = (id) => guardedDelete(id, 'PROMOTION', () => refreshData('promotions'))
```

- [ ] **Step 5: Migrate FleetTab**

```tsx
const { user, onLogout } = useOutletContext<AdminOutletContext>();
```

- [ ] **Step 6: Migrate RoomsTab**

```tsx
const { data, refreshData, setData } = useOutletContext<AdminOutletContext>();
// roomTypes = data.roomTypes, rooms = data.rooms, locations = data.locations
// onRefresh = async () => { await refreshData('roomTypes'); await refreshData('rooms'); }
// setRoomTypes, setRooms, setLocations via setData
```

- [ ] **Step 7: Migrate UsersTab**

```tsx
const { data, refreshData, setData, guardedDelete, user } = useOutletContext<AdminOutletContext>();
// users = data.users, userRole = user.role
// onRefresh = () => refreshData('users')
// setUsers = (u) => setData(prev => ({ ...prev, users: u }))
// onDelete = (id) => guardedDelete(id, 'USER', () => refreshData('users'))
```

- [ ] **Step 8: Migrate GuestsTab**

```tsx
const { data, refreshData, setData, guardedDelete } = useOutletContext<AdminOutletContext>();
// users = data.users, roomTypes = data.roomTypes
// onRefresh = () => refreshData('users')
// setUsers, onDelete similar to UsersTab
```

- [ ] **Step 9: Migrate VehiclesTab**

```tsx
// VehiclesTab hiện nhận onRefresh={async () => {}} — empty function
// Chỉ cần bỏ props, có thể không cần context nếu self-contained
const { refreshData } = useOutletContext<AdminOutletContext>();
```

- [ ] **Step 10: ResortUiTab và ChatbotModule**

Cả 2 hiện tại nhận zero props — không cần thay đổi gì. Chỉ cần verify chúng vẫn hoạt động khi render qua Outlet.

- [ ] **Step 11: Verify TypeCheck**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors from tab components. Có thể vẫn lỗi App.tsx — fix Task 8.

- [ ] **Step 12: Commit**

```bash
git add components/admin/tabs/
git commit -m "refactor(admin): migrate all tab components to useOutletContext"
```

---

### Task 8: Update App.tsx route config — nested routes

**Files:**
- Modify: `App.tsx`

- [ ] **Step 1: Thêm lazy imports cho tab components**

Ở đầu App.tsx, thay thế AdminPortal lazy import:

```tsx
// Bỏ dòng cũ:
// const AdminPortal = lazy(() => import('./components/admin').then(m => ({ default: m.AdminPortal })));

// Thêm:
const AdminShell = lazy(() => import('./components/admin/AdminShell').then(m => ({ default: m.AdminShell })));
const LocationsTab = lazy(() => import('./components/admin/tabs/Locations/LocationsTab').then(m => ({ default: m.LocationsTab })));
const MenuTab = lazy(() => import('./components/admin/tabs/Menu/MenuTab').then(m => ({ default: m.MenuTab })));
const EventsTab = lazy(() => import('./components/admin/tabs/Events/EventsTab').then(m => ({ default: m.EventsTab })));
const PromosTab = lazy(() => import('./components/admin/tabs/Promos/PromosTab').then(m => ({ default: m.PromosTab })));
const UsersTab = lazy(() => import('./components/admin/tabs/Users/UsersTab').then(m => ({ default: m.UsersTab })));
const GuestsTab = lazy(() => import('./components/admin/tabs/Guests/GuestsTab').then(m => ({ default: m.GuestsTab })));
const RoomsTab = lazy(() => import('./components/admin/tabs/Rooms/RoomsTab').then(m => ({ default: m.RoomsTab })));
const HistoryTab = lazy(() => import('./components/admin/tabs/History/HistoryTab').then(m => ({ default: m.HistoryTab })));
const FleetTab = lazy(() => import('./components/admin/tabs/Fleet/FleetTab').then(m => ({ default: m.FleetTab })));
const VehiclesTab = lazy(() => import('./components/admin/tabs/Vehicles/VehiclesTab').then(m => ({ default: m.VehiclesTab })));
const ResortUiTab = lazy(() => import('./components/admin/tabs/ResortUi/ResortUiTab').then(m => ({ default: m.ResortUiTab })));
const ChatbotModule = lazy(() => import('./components/admin/tabs/Chatbot').then(m => ({ default: m.ChatbotModule })));
```

- [ ] **Step 2: Update AdminDashboardWrapper**

AdminDashboardWrapper hiện render `<AdminPortal>` hoặc `<SupervisorShell>`. Đổi thành render `<AdminShell>`:

```tsx
const AdminDashboardWrapper: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    useEffect(() => {
        try {
            if (typeof window !== 'undefined' && window.localStorage) {
                const savedUser = localStorage.getItem('furama_user');
                if (savedUser) {
                    try {
                        setCurrentUser(JSON.parse(savedUser));
                    } catch (e) {
                        console.error('Failed to parse user:', e);
                    }
                }
            }
        } catch (e) {
            console.error('Failed to load user from localStorage:', e);
        }
    }, []);

    if (!currentUser) return null;

    if (currentUser.role === UserRole.SUPERVISOR) {
        return (
            <Suspense fallback={<Loading size="md" message="Loading..." />}>
                <SupervisorShell user={currentUser} onLogout={onLogout} />
            </Suspense>
        );
    }

    return (
        <Suspense fallback={<Loading size="md" message="Loading..." />}>
            <AdminShell user={currentUser} onLogout={onLogout} />
        </Suspense>
    );
};
```

- [ ] **Step 3: Đổi route config từ single route sang nested routes**

```tsx
<Route
    path="/admin"
    element={
        <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.SUPERVISOR]} redirectTo="/admin/login">
            <AdminDashboardWrapper onLogout={handleLogout} />
        </ProtectedRoute>
    }
>
    <Route index element={<Navigate to="locations" replace />} />
    <Route path="locations" element={<LocationsTab />} />
    <Route path="menu" element={<MenuTab />} />
    <Route path="events" element={<EventsTab />} />
    <Route path="promos" element={<PromosTab />} />
    <Route path="users" element={<AdminRouteGuard userRole={/* from context */}><UsersTab /></AdminRouteGuard>} />
    <Route path="guests" element={<GuestsTab />} />
    <Route path="rooms" element={<RoomsTab />} />
    <Route path="history" element={<HistoryTab />} />
    <Route path="fleet" element={<FleetTab />} />
    <Route path="vehicles" element={<AdminRouteGuard userRole={/* from context */}><VehiclesTab /></AdminRouteGuard>} />
    <Route path="resort-ui" element={<AdminRouteGuard userRole={/* from context */}><ResortUiTab /></AdminRouteGuard>} />
    <Route path="chatbot" element={<AdminRouteGuard userRole={/* from context */}><ChatbotModule /></AdminRouteGuard>} />
</Route>
```

Note: `AdminRouteGuard` cần `userRole` — vì App.tsx không trực tiếp biết user role ở route definition time, move guard logic vào AdminShell thay thế. AdminShell đã có `user.role`, nên guard check sẽ wrap trong shell hoặc dùng outlet context bên trong mỗi admin-only tab. Simpler approach: đặt guard check trong `AdminRouteGuard` đọc user từ localStorage (giống AdminDashboardWrapper):

```tsx
// Simplified: AdminRouteGuard reads user from localStorage
export const AdminRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const location = useLocation();
    const segments = location.pathname.split('/');
    const routeSegment = segments[segments.length - 1];
    const tabType = ROUTE_TO_TAB[routeSegment];

    const savedUser = localStorage.getItem('furama_user');
    const userRole = savedUser ? JSON.parse(savedUser).role : null;

    if (tabType && ADMIN_ONLY_TABS.includes(tabType) && userRole !== UserRole.ADMIN) {
        return <Navigate to={`/admin/${DEFAULT_ADMIN_ROUTE}`} replace />;
    }

    return <>{children}</>;
};
```

Hoặc đơn giản hơn: AdminRouteGuard dùng `useOutletContext` vì nó render bên trong Outlet:

```tsx
export const AdminRouteGuard: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useOutletContext<AdminOutletContext>();
    const location = useLocation();
    const routeSegment = location.pathname.split('/').pop() || '';
    const tabType = ROUTE_TO_TAB[routeSegment];

    if (tabType && ADMIN_ONLY_TABS.includes(tabType) && user.role !== UserRole.ADMIN) {
        return <Navigate to={`/admin/${DEFAULT_ADMIN_ROUTE}`} replace />;
    }

    return <>{children}</>;
};
```

Vì AdminRouteGuard render bên trong `<Outlet>`, nó có access tới outlet context. Approach này clean nhất.

Khi đó route config đơn giản:

```tsx
<Route path="users" element={<AdminRouteGuard><UsersTab /></AdminRouteGuard>} />
<Route path="vehicles" element={<AdminRouteGuard><VehiclesTab /></AdminRouteGuard>} />
<Route path="resort-ui" element={<AdminRouteGuard><ResortUiTab /></AdminRouteGuard>} />
<Route path="chatbot" element={<AdminRouteGuard><ChatbotModule /></AdminRouteGuard>} />
```

- [ ] **Step 4: Verify TypeCheck**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors

- [ ] **Step 5: Commit**

```bash
git add App.tsx components/admin/AdminRouteGuard.tsx
git commit -m "feat(admin): configure nested routes with lazy loading in App.tsx"
```

---

### Task 9: Update Vite manual chunks config

**Files:**
- Modify: `vite.config.ts`

- [ ] **Step 1: Bỏ admin-module chunk**

Vì admin tabs giờ lazy load riêng, Vite sẽ tự tách chunk. Bỏ `admin-module` manual chunk:

Trong `vite.config.ts`, thay block:

```typescript
// Admin module chunk
if (id.includes('components/admin') || id.includes('hooks/useAdmin')) {
    return 'admin-module';
}
```

Thành:

```typescript
// Admin shell (layout) — tabs lazy loaded separately
if (id.includes('components/admin') && !id.includes('components/admin/tabs')) {
    return 'admin-shell';
}
```

Giải thích: AdminShell, AdminHeader, AdminTabs, constants vẫn gom vào 1 chunk `admin-shell`. Các tab components (`components/admin/tabs/*`) để Vite tự split vì chúng lazy import.

- [ ] **Step 2: Verify build**

Run: `npm run build 2>&1 | tail -30`
Expected: Build thành công, thấy nhiều chunk files cho admin tabs

- [ ] **Step 3: Commit**

```bash
git add vite.config.ts
git commit -m "refactor(admin): update vite chunks for lazy-loaded admin tabs"
```

---

### Task 10: Update index.ts exports

**Files:**
- Modify: `components/admin/index.ts`

- [ ] **Step 1: Update exports**

```typescript
export { AdminShell } from './AdminShell';
export { AdminHeader } from './AdminHeader';
export { AdminTabs } from './AdminTabs';
export { AdminRouteGuard } from './AdminRouteGuard';
export * from './constants';
```

Bỏ `AdminShell as AdminPortal` alias — App.tsx giờ import trực tiếp `AdminShell`.

- [ ] **Step 2: Verify TypeCheck**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add components/admin/index.ts
git commit -m "refactor(admin): update index exports for route-based architecture"
```

---

### Task 11: Full build + manual test

- [ ] **Step 1: TypeCheck toàn bộ**

Run: `npx tsc --noEmit --pretty`
Expected: Zero errors

- [ ] **Step 2: Build production**

Run: `npm run build`
Expected: Build thành công

- [ ] **Step 3: Dev server test**

Run: `npm run dev`

Test checklist:
1. Vào `/admin` → redirect tới `/admin/locations` ✓
2. Click từng tab → URL thay đổi tương ứng ✓
3. Browser back/forward hoạt động ✓
4. Bookmark `/admin/fleet` → mở lại đúng tab ✓
5. Supervisor login → không thấy Users/Vehicles/ResortUI/Chatbot tabs ✓
6. Supervisor truy cập trực tiếp `/admin/users` → redirect về `/admin/locations` ✓
7. Lazy loading: mở Network tab, click tab mới → thấy chunk load ✓

- [ ] **Step 4: Final commit nếu có fix**

```bash
git add -A
git commit -m "fix(admin): address issues found during manual testing"
```
