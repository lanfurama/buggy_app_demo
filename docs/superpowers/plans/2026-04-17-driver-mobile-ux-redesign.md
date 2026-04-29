# Driver Module Mobile UX Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the driver module mobile UX to maximize content visibility, using a full-screen map background + draggable bottom sheet pattern (Uber/Grab style).

**Architecture:** Replace the current header + scrollable content + bottom tabs layout with a compact header (~48px), full-screen Leaflet map background, and a 3-snap-point draggable bottom sheet. Profile info moves to a slide-out drawer. Online toggle + tab switching lives in the sheet header.

**Tech Stack:** React 19, TypeScript, Tailwind CSS, Leaflet (existing CDN), lucide-react icons

---

### Task 1: Create `useBottomSheet` Hook

**Files:**
- Create: `components/driver/hooks/useBottomSheet.ts`

- [ ] **Step 1: Create the hook file**

```typescript
// components/driver/hooks/useBottomSheet.ts
import { useCallback, useEffect, useRef, useState } from 'react';

export type SnapPoint = 'collapsed' | 'half' | 'expanded';

interface UseBottomSheetOptions {
  /** Percentage of viewport height for each snap point */
  snapPercents?: { collapsed: number; half: number; expanded: number };
  defaultSnap?: SnapPoint;
}

interface UseBottomSheetReturn {
  snapPoint: SnapPoint;
  sheetHeight: number;
  isDragging: boolean;
  snapTo: (point: SnapPoint) => void;
  dragHandleProps: {
    onTouchStart: (e: React.TouchEvent) => void;
    onTouchMove: (e: React.TouchEvent) => void;
    onTouchEnd: (e: React.TouchEvent) => void;
  };
  sheetRef: React.RefObject<HTMLDivElement | null>;
}

const DEFAULT_SNAPS = { collapsed: 15, half: 50, expanded: 85 };

export const useBottomSheet = (options?: UseBottomSheetOptions): UseBottomSheetReturn => {
  const { snapPercents = DEFAULT_SNAPS, defaultSnap = 'half' } = options ?? {};
  const [snapPoint, setSnapPoint] = useState<SnapPoint>(defaultSnap);
  const [isDragging, setIsDragging] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const startY = useRef(0);
  const startHeight = useRef(0);
  const currentHeight = useRef(0);
  const lastTimestamp = useRef(0);
  const velocity = useRef(0);

  const getSnapHeight = useCallback((point: SnapPoint): number => {
    const vh = window.innerHeight;
    return Math.round(vh * (snapPercents[point] / 100));
  }, [snapPercents]);

  const [sheetHeight, setSheetHeight] = useState(() => {
    if (typeof window === 'undefined') return 400;
    return getSnapHeight(defaultSnap);
  });

  // Update height on window resize
  useEffect(() => {
    const handleResize = () => {
      setSheetHeight(getSnapHeight(snapPoint));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [snapPoint, getSnapHeight]);

  const snapTo = useCallback((point: SnapPoint) => {
    setSnapPoint(point);
    const h = getSnapHeight(point);
    setSheetHeight(h);
    currentHeight.current = h;
  }, [getSnapHeight]);

  const findNearestSnap = useCallback((height: number, vel: number): SnapPoint => {
    const points: SnapPoint[] = ['collapsed', 'half', 'expanded'];
    const heights = points.map(p => getSnapHeight(p));

    // If velocity is significant, snap in swipe direction
    if (Math.abs(vel) > 0.5) {
      const currentIdx = points.indexOf(snapPoint);
      if (vel > 0 && currentIdx < points.length - 1) return points[currentIdx + 1]; // swiping up
      if (vel < 0 && currentIdx > 0) return points[currentIdx - 1]; // swiping down
    }

    // Otherwise snap to nearest
    let nearest = points[0];
    let minDist = Math.abs(height - heights[0]);
    for (let i = 1; i < points.length; i++) {
      const dist = Math.abs(height - heights[i]);
      if (dist < minDist) {
        minDist = dist;
        nearest = points[i];
      }
    }
    return nearest;
  }, [getSnapHeight, snapPoint]);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
    startHeight.current = currentHeight.current || getSnapHeight(snapPoint);
    lastTimestamp.current = Date.now();
    velocity.current = 0;
    setIsDragging(true);
  }, [snapPoint, getSnapHeight]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    const deltaY = startY.current - e.touches[0].clientY;
    const newHeight = Math.max(
      getSnapHeight('collapsed'),
      Math.min(getSnapHeight('expanded'), startHeight.current + deltaY)
    );

    const now = Date.now();
    const dt = now - lastTimestamp.current;
    if (dt > 0) {
      velocity.current = deltaY / dt; // positive = swiping up
    }
    lastTimestamp.current = now;

    currentHeight.current = newHeight;
    // Direct DOM manipulation for smooth 60fps drag
    if (sheetRef.current) {
      sheetRef.current.style.height = `${newHeight}px`;
      sheetRef.current.style.transition = 'none';
    }
  }, [getSnapHeight]);

  const onTouchEnd = useCallback(() => {
    setIsDragging(false);
    const nearest = findNearestSnap(currentHeight.current, velocity.current);
    const h = getSnapHeight(nearest);

    if (sheetRef.current) {
      sheetRef.current.style.transition = 'height 300ms cubic-bezier(0.25, 1, 0.5, 1)';
      sheetRef.current.style.height = `${h}px`;
    }

    setSnapPoint(nearest);
    setSheetHeight(h);
    currentHeight.current = h;
  }, [findNearestSnap, getSnapHeight]);

  // Sync currentHeight ref when snapPoint changes programmatically
  useEffect(() => {
    currentHeight.current = getSnapHeight(snapPoint);
  }, [snapPoint, getSnapHeight]);

  return {
    snapPoint,
    sheetHeight,
    isDragging,
    snapTo,
    dragHandleProps: { onTouchStart, onTouchMove, onTouchEnd },
    sheetRef,
  };
};
```

- [ ] **Step 2: Verify the file compiles**

Run: `npx tsc --noEmit components/driver/hooks/useBottomSheet.ts 2>&1 | head -20`

If there are import path issues, fix them. The hook is self-contained with no external deps beyond React.

- [ ] **Step 3: Commit**

```bash
git add components/driver/hooks/useBottomSheet.ts
git commit -m "feat(driver): add useBottomSheet hook with 3-snap-point drag logic"
```

---

### Task 2: Create `DriverBottomSheet` Component

**Files:**
- Create: `components/driver/DriverBottomSheet.tsx`

- [ ] **Step 1: Create the bottom sheet component**

```typescript
// components/driver/DriverBottomSheet.tsx
import React, { type ReactNode } from 'react';
import { ListTodo, History, Power } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { useBottomSheet, type SnapPoint } from './hooks/useBottomSheet';

interface DriverBottomSheetProps {
  viewMode: 'REQUESTS' | 'HISTORY';
  onViewModeChange: (mode: 'REQUESTS' | 'HISTORY') => void;
  isOnline: boolean;
  onToggleOnline: () => void;
  requestsCount: number;
  historyCount: number;
  children: ReactNode;
  snapPoint: SnapPoint;
  onSnapChange: (snap: SnapPoint) => void;
}

export const DriverBottomSheet: React.FC<DriverBottomSheetProps> = React.memo(({
  viewMode,
  onViewModeChange,
  isOnline,
  onToggleOnline,
  requestsCount,
  historyCount,
  children,
  snapPoint: externalSnap,
  onSnapChange,
}) => {
  const { t } = useTranslation();
  const { sheetHeight, isDragging, dragHandleProps, sheetRef, snapTo } = useBottomSheet({
    defaultSnap: externalSnap,
  });

  // Sync external snap changes
  const handleSnapTo = (point: SnapPoint) => {
    snapTo(point);
    onSnapChange(point);
  };

  const isExpanded = externalSnap === 'expanded';
  const isCollapsed = externalSnap === 'collapsed';

  return (
    <div
      ref={sheetRef}
      className="fixed bottom-0 left-0 right-0 z-10 bg-white rounded-t-3xl shadow-[0_-4px_30px_rgba(0,0,0,0.12)] flex flex-col"
      style={{
        height: `${sheetHeight}px`,
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        transition: isDragging ? 'none' : 'height 300ms cubic-bezier(0.25, 1, 0.5, 1)',
      }}
    >
      {/* Drag handle area */}
      <div
        className="flex-shrink-0 pt-2.5 pb-1.5 px-4 cursor-grab active:cursor-grabbing touch-manipulation"
        {...dragHandleProps}
      >
        {/* Handle bar */}
        <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3" />

        {/* Sheet header: Online toggle + Tabs */}
        <div className="flex items-center gap-3">
          {/* Online/Offline toggle */}
          <button
            onClick={onToggleOnline}
            className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm transition-all touch-manipulation active:scale-95 min-h-[40px] ${
              isOnline
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/30'
                : 'bg-gray-200 text-gray-500'
            }`}
          >
            <Power size={16} strokeWidth={2.5} />
            <span>{isOnline ? t('driver_online') : t('driver_offline')}</span>
          </button>

          {/* Spacer */}
          <div className="flex-1" />

          {/* Tab pills */}
          <div className="flex bg-gray-100 rounded-full p-1 gap-0.5">
            <button
              onClick={() => onViewModeChange('REQUESTS')}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all touch-manipulation min-h-[32px] ${
                viewMode === 'REQUESTS'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500'
              }`}
            >
              <ListTodo size={14} />
              <span>{t('driver_requests')}</span>
              {requestsCount > 0 && (
                <span className="bg-red-500 text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center">
                  {requestsCount > 9 ? '9+' : requestsCount}
                </span>
              )}
            </button>
            <button
              onClick={() => onViewModeChange('HISTORY')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all touch-manipulation min-h-[32px] ${
                viewMode === 'HISTORY'
                  ? 'bg-white text-emerald-700 shadow-sm'
                  : 'text-gray-500'
              }`}
            >
              <History size={14} />
              <span>{t('driver_history')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Collapsed summary — only when collapsed */}
      {isCollapsed && (
        <div className="px-4 py-2 text-xs font-semibold text-gray-500">
          {requestsCount > 0
            ? `${requestsCount} ${t('driver_rides_pending') || 'rides pending'}`
            : t('driver_waiting_requests')}
        </div>
      )}

      {/* Scrollable content area */}
      <div
        className={`flex-1 min-h-0 ${isCollapsed ? 'overflow-hidden' : 'overflow-y-auto overscroll-contain'}`}
      >
        {children}
      </div>
    </div>
  );
});
```

- [ ] **Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit components/driver/DriverBottomSheet.tsx 2>&1 | head -20`

- [ ] **Step 3: Commit**

```bash
git add components/driver/DriverBottomSheet.tsx
git commit -m "feat(driver): add DriverBottomSheet with drag handle, online toggle, tab pills"
```

---

### Task 3: Create `DriverHeaderCompact` Component

**Files:**
- Create: `components/driver/DriverHeaderCompact.tsx`

- [ ] **Step 1: Create the compact header**

```typescript
// components/driver/DriverHeaderCompact.tsx
import React, { useMemo } from 'react';
import { Truck, ChevronDown } from 'lucide-react';
import NotificationBell from '../NotificationBell';
import { useTranslation } from '../../contexts/LanguageContext';
import type { DriverVehicleAssignment } from './VehicleSelector';

interface DriverHeaderCompactProps {
  driverName: string;
  gpsStatus?: {
    accuracy: number | null;
    isStale: boolean;
    isDenied: boolean;
    isUnavailable: boolean;
  };
  vehicleAssignment?: DriverVehicleAssignment | null;
  currentDriverId: string | null;
  onOpenProfile: () => void;
  onOpenVehicleSwitch: () => void;
}

export const DriverHeaderCompact: React.FC<DriverHeaderCompactProps> = React.memo(({
  driverName,
  gpsStatus,
  vehicleAssignment,
  currentDriverId,
  onOpenProfile,
  onOpenVehicleSwitch,
}) => {
  const { t } = useTranslation();

  const gpsDot = useMemo(() => {
    if (!gpsStatus) return 'bg-emerald-400';
    const denied = gpsStatus.isDenied || (gpsStatus.isUnavailable && gpsStatus.isStale);
    if (denied) return 'bg-red-400';
    const weak = gpsStatus.accuracy !== null && gpsStatus.accuracy > 50;
    if (weak) return 'bg-yellow-400';
    return 'bg-emerald-400';
  }, [gpsStatus]);

  const initials = useMemo(() =>
    driverName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0])
      .join('')
      .toUpperCase(),
    [driverName]
  );

  return (
    <header
      className="fixed top-0 left-0 right-0 z-20 bg-emerald-900/95 backdrop-blur-sm"
      style={{ paddingTop: 'max(0px, env(safe-area-inset-top))' }}
    >
      <div className="h-12 px-3 flex items-center gap-2.5">
        {/* Avatar — opens profile drawer */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex-shrink-0 active:opacity-75 transition-opacity relative"
          aria-label={t('driver_profile_title')}
        >
          <div className="w-8 h-8 rounded-full bg-white/20 border-2 border-white/30 flex items-center justify-center text-white font-bold text-xs">
            {initials || '?'}
          </div>
          {/* GPS dot on avatar */}
          <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-emerald-900 ${gpsDot}`} />
        </button>

        {/* Driver name */}
        <span className="font-bold text-sm text-white truncate max-w-[100px]">
          {driverName}
        </span>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Vehicle selector pill */}
        <button
          type="button"
          onClick={onOpenVehicleSwitch}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-white/15 hover:bg-white/25 border border-white/20 rounded-full transition-colors flex-shrink-0 active:bg-white/30 touch-manipulation min-h-[36px]"
        >
          <Truck size={12} className="text-emerald-200" />
          <span className="text-xs font-bold text-white">
            {vehicleAssignment?.vehicle_number || t('driver_vehicle_select')}
          </span>
          <ChevronDown size={10} className="text-emerald-200" />
        </button>

        {/* Notification bell */}
        {currentDriverId && (
          <div className="flex items-center justify-center w-9 h-9 bg-white/10 rounded-lg border border-white/20">
            <NotificationBell userId={currentDriverId} variant="dark" />
          </div>
        )}
      </div>
    </header>
  );
});
```

- [ ] **Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit components/driver/DriverHeaderCompact.tsx 2>&1 | head -20`

- [ ] **Step 3: Commit**

```bash
git add components/driver/DriverHeaderCompact.tsx
git commit -m "feat(driver): add DriverHeaderCompact — single row 48px header"
```

---

### Task 4: Create `ProfileDrawer` Component

**Files:**
- Create: `components/driver/ProfileDrawer.tsx`

- [ ] **Step 1: Create the profile drawer**

```typescript
// components/driver/ProfileDrawer.tsx
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Star, X, LogOut, Globe } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { DriverSchedule } from '../../services/dataService';
import { ScheduleSection } from './ScheduleSection';

interface ProfileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  driverName: string;
  driverRating: number;
  schedules: DriverSchedule[];
  onLogout: () => void;
  onOpenProfile: () => void;
}

export const ProfileDrawer: React.FC<ProfileDrawerProps> = React.memo(({
  isOpen,
  onClose,
  driverName,
  driverRating,
  schedules,
  onLogout,
  onOpenProfile,
}) => {
  const { language, setLanguage, t } = useTranslation();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);

  // Reset confirm on close
  useEffect(() => {
    if (!isOpen) setConfirmLogout(false);
  }, [isOpen]);

  const initials = useMemo(() =>
    driverName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0])
      .join('')
      .toUpperCase(),
    [driverName]
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-40 flex" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 transition-opacity duration-300" />

      {/* Drawer */}
      <div
        ref={drawerRef}
        className="relative w-72 h-full bg-white shadow-2xl flex flex-col animate-in slide-in-from-left duration-300"
        style={{ paddingTop: 'max(16px, env(safe-area-inset-top))' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-gray-500 hover:bg-gray-200 active:bg-gray-300 touch-manipulation z-10"
          style={{ marginTop: 'max(0px, env(safe-area-inset-top))' }}
        >
          <X size={16} />
        </button>

        {/* Profile section */}
        <div className="px-5 pt-4 pb-5 border-b border-gray-100">
          <button
            onClick={onOpenProfile}
            className="flex items-center gap-3 w-full text-left active:opacity-75 transition-opacity touch-manipulation"
          >
            <div className="w-14 h-14 rounded-full bg-emerald-100 border-2 border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-lg flex-shrink-0">
              {initials || '?'}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-base text-gray-900 truncate">{driverName}</div>
              <div className="flex items-center gap-1 mt-0.5">
                <Star size={12} className="text-amber-400 fill-amber-400" />
                <span className="text-sm font-semibold text-gray-600 tabular-nums">
                  {Number.isFinite(driverRating) ? driverRating.toFixed(1) : driverRating}
                </span>
              </div>
              <span className="text-xs text-emerald-600 font-medium">{t('driver_edit_profile') || 'Edit profile'}</span>
            </div>
          </button>
        </div>

        {/* Language switcher */}
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2 mb-2">
            <Globe size={16} className="text-gray-400" />
            <span className="text-sm font-semibold text-gray-700">{t('language') || 'Language'}</span>
          </div>
          <div className="flex rounded-lg overflow-hidden border border-gray-200">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`flex-1 px-4 py-2.5 text-sm font-bold touch-manipulation transition-colors ${
                language === 'en'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50 active:bg-gray-100'
              }`}
            >English</button>
            <button
              type="button"
              onClick={() => setLanguage('vi')}
              className={`flex-1 px-4 py-2.5 text-sm font-bold touch-manipulation transition-colors ${
                language === 'vi'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50 active:bg-gray-100'
              }`}
            >Tiếng Việt</button>
          </div>
        </div>

        {/* Schedule */}
        <div className="px-5 py-4 border-b border-gray-100 flex-1 overflow-y-auto">
          <ScheduleSection schedules={schedules} />
        </div>

        {/* Logout */}
        <div className="px-5 py-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          {!confirmLogout ? (
            <button
              onClick={() => setConfirmLogout(true)}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-50 text-red-600 font-bold text-sm border border-red-200 hover:bg-red-100 active:bg-red-200 touch-manipulation transition-colors min-h-[48px]"
            >
              <LogOut size={16} />
              <span>{t('logout')}</span>
            </button>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-gray-800 text-center">{t('logout')}?</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmLogout(false)}
                  className="flex-1 min-h-[44px] px-3 py-2 text-sm font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 active:bg-gray-300 border border-gray-200 rounded-lg touch-manipulation transition-colors"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={onLogout}
                  className="flex-1 min-h-[44px] px-3 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 active:bg-red-800 rounded-lg touch-manipulation transition-colors shadow-sm"
                >
                  {t('logout')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
```

- [ ] **Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit components/driver/ProfileDrawer.tsx 2>&1 | head -20`

- [ ] **Step 3: Commit**

```bash
git add components/driver/ProfileDrawer.tsx
git commit -m "feat(driver): add ProfileDrawer — slide-out drawer for profile, language, logout"
```

---

### Task 5: Create `DriverMapBackground` Component

**Files:**
- Create: `components/driver/DriverMapBackground.tsx`

- [ ] **Step 1: Create the map background component**

This wraps the existing `DriverNavigationMap` logic to render full-screen behind the bottom sheet. It reuses the Leaflet singleton loader and marker logic from `DriverNavigationMap.tsx`.

```typescript
// components/driver/DriverMapBackground.tsx
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { LocateFixed } from 'lucide-react';
import type { SnapPoint } from './hooks/useBottomSheet';

declare global {
  interface Window {
    L: any;
    __leafletLoading?: Promise<void>;
  }
}

function loadLeafletOnce(): Promise<void> {
  if (window.L) return Promise.resolve();
  if (window.__leafletLoading) return window.__leafletLoading;

  window.__leafletLoading = new Promise<void>((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(link);

    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => resolve();
    document.body.appendChild(script);
  });

  return window.__leafletLoading;
}

const isValidCoords = (c: any): c is { lat: number; lng: number } =>
  c && typeof c.lat === 'number' && !isNaN(c.lat) && typeof c.lng === 'number' && !isNaN(c.lng);

interface DriverMapBackgroundProps {
  driverCoords: { lat: number; lng: number } | null;
  pickupCoords?: { lat: number; lng: number } | null;
  destCoords?: { lat: number; lng: number } | null;
  pickupName?: string;
  destName?: string;
  isOnTrip?: boolean;
  snapPoint: SnapPoint;
  headerHeight?: number;
}

export const DriverMapBackground: React.FC<DriverMapBackgroundProps> = React.memo(({
  driverCoords,
  pickupCoords,
  destCoords,
  pickupName,
  destName,
  isOnTrip = false,
  snapPoint,
  headerHeight = 48,
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const targetMarkerRef = useRef<any>(null);
  const routeLineRef = useRef<any>(null);
  const hasFittedRef = useRef(false);
  const prevTargetKeyRef = useRef('');
  const [isReady, setIsReady] = useState(false);

  // Init map
  useEffect(() => {
    let cancelled = false;
    loadLeafletOnce().then(() => {
      if (cancelled || !mapRef.current || leafletMap.current) return;
      if (!document.getElementById('leaflet-ping-style')) {
        const style = document.createElement('style');
        style.id = 'leaflet-ping-style';
        style.textContent = `@keyframes leaflet-ping{0%{transform:scale(1);opacity:0.6}100%{transform:scale(2);opacity:0}}`;
        document.head.appendChild(style);
      }
      const L = window.L;
      const center: [number, number] = driverCoords
        ? [driverCoords.lat, driverCoords.lng]
        : [16.115, 108.28]; // Resort default

      leafletMap.current = L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
        preferCanvas: true,
      }).setView(center, 16);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        updateWhenZooming: false,
        updateWhenIdle: true,
      }).addTo(leafletMap.current);

      setIsReady(true);
    });
    return () => {
      cancelled = true;
      if (leafletMap.current) {
        leafletMap.current.remove();
        leafletMap.current = null;
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Disable interaction when sheet is expanded
  useEffect(() => {
    if (!leafletMap.current) return;
    if (snapPoint === 'expanded') {
      leafletMap.current.dragging.disable();
      leafletMap.current.touchZoom.disable();
      leafletMap.current.scrollWheelZoom.disable();
    } else {
      leafletMap.current.dragging.enable();
      leafletMap.current.touchZoom.enable();
      leafletMap.current.scrollWheelZoom.enable();
    }
  }, [snapPoint, isReady]);

  // Invalidate size when snap changes (map area changes)
  useEffect(() => {
    if (leafletMap.current) {
      setTimeout(() => leafletMap.current?.invalidateSize(), 350);
    }
  }, [snapPoint]);

  // Update markers
  useEffect(() => {
    if (!isReady || !window.L || !leafletMap.current) return;
    const L = window.L;

    // Driver marker
    if (isValidCoords(driverCoords)) {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.setLatLng([driverCoords.lat, driverCoords.lng]);
      } else {
        const icon = L.divIcon({
          className: 'custom-div-icon',
          html: `<div style="display:flex;flex-direction:column;align-items:center;">
            <div style="width:36px;height:36px;background:#2563eb;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;position:relative;">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
              <div style="position:absolute;inset:-4px;border-radius:50%;border:2px solid #2563eb;opacity:0.5;animation:leaflet-ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></div>
            </div>
            <div style="margin-top:2px;padding:1px 6px;background:#2563eb;color:white;border-radius:4px;font-size:9px;font-weight:800;letter-spacing:0.5px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,0.2);">YOU</div>
          </div>`,
          iconSize: [36, 52],
          iconAnchor: [18, 18],
        });
        driverMarkerRef.current = L.marker([driverCoords.lat, driverCoords.lng], { icon }).addTo(leafletMap.current);
      }
    }

    // Target marker (pickup or destination)
    const target = isOnTrip ? destCoords : pickupCoords;
    const targetName = isOnTrip ? destName : pickupName;
    const targetKey = `${isOnTrip}-${target?.lat}-${target?.lng}`;

    if (targetKey !== prevTargetKeyRef.current) {
      prevTargetKeyRef.current = targetKey;
      if (targetMarkerRef.current) {
        leafletMap.current.removeLayer(targetMarkerRef.current);
        targetMarkerRef.current = null;
      }
      if (routeLineRef.current) {
        leafletMap.current.removeLayer(routeLineRef.current);
        routeLineRef.current = null;
      }

      if (isValidCoords(target)) {
        const color = isOnTrip ? '#059669' : '#d97706';
        const label = isOnTrip ? 'Destination' : 'Pickup';
        const icon = L.divIcon({
          className: 'custom-div-icon',
          html: `<div style="display:flex;flex-direction:column;align-items:center;">
            <div style="padding:4px 8px;background:${color};color:white;border-radius:6px;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);max-width:140px;overflow:hidden;text-overflow:ellipsis;text-align:center;line-height:1.3;">
              <div style="font-size:8px;opacity:0.85;text-transform:uppercase;letter-spacing:0.5px;">${label}</div>
              <div>${targetName || label}</div>
            </div>
            <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:6px solid ${color};"></div>
            <div style="width:8px;height:8px;background:${color};border-radius:50%;border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,0.3);margin-top:-2px;"></div>
          </div>`,
          iconSize: [140, 60],
          iconAnchor: [70, 60],
        });
        targetMarkerRef.current = L.marker([target.lat, target.lng], { icon }).addTo(leafletMap.current);

        // Route line
        if (isValidCoords(driverCoords)) {
          routeLineRef.current = L.polyline(
            [[driverCoords.lat, driverCoords.lng], [target.lat, target.lng]],
            { color, weight: 4, opacity: 0.6, dashArray: '10, 10' }
          ).addTo(leafletMap.current);
        }
      }
      hasFittedRef.current = false;
    }

    // Fit bounds
    if (!hasFittedRef.current) {
      const pts: [number, number][] = [];
      if (isValidCoords(driverCoords)) pts.push([driverCoords.lat, driverCoords.lng]);
      if (isValidCoords(target)) pts.push([target.lat, target.lng]);

      if (pts.length >= 2) {
        leafletMap.current.fitBounds(L.latLngBounds(pts), { padding: [60, 60] });
        hasFittedRef.current = true;
      } else if (pts.length === 1) {
        leafletMap.current.setView(pts[0], 17);
        hasFittedRef.current = true;
      }
    }
  }, [isReady, driverCoords, pickupCoords, destCoords, pickupName, destName, isOnTrip]);

  const handleRecenter = useCallback(() => {
    if (driverCoords && leafletMap.current) {
      leafletMap.current.setView([driverCoords.lat, driverCoords.lng], 18);
    }
  }, [driverCoords]);

  return (
    <div
      className="absolute inset-0 z-0"
      style={{ top: `calc(${headerHeight}px + max(0px, env(safe-area-inset-top)))` }}
    >
      {/* Loading state */}
      {!isReady && (
        <div className="absolute inset-0 z-[5] bg-gray-100 flex items-center justify-center animate-pulse">
          <div className="flex flex-col items-center gap-2 text-gray-400">
            <LocateFixed size={28} className="animate-spin" />
            <span className="text-xs font-medium">Loading map...</span>
          </div>
        </div>
      )}

      <div ref={mapRef} className="w-full h-full" />

      {/* Recenter button */}
      {snapPoint !== 'expanded' && (
        <button
          onClick={handleRecenter}
          className="absolute top-3 left-3 z-10 p-3 bg-white/90 backdrop-blur-sm rounded-lg shadow-md text-blue-600 hover:bg-white active:scale-95 transition-all border border-blue-100 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation"
        >
          <LocateFixed size={20} />
        </button>
      )}
    </div>
  );
});
```

- [ ] **Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit components/driver/DriverMapBackground.tsx 2>&1 | head -20`

- [ ] **Step 3: Commit**

```bash
git add components/driver/DriverMapBackground.tsx
git commit -m "feat(driver): add DriverMapBackground — full-screen Leaflet map behind bottom sheet"
```

---

### Task 6: Modify `CurrentJobCard` — Remove Embedded Map

**Files:**
- Modify: `components/driver/CurrentJobCard.tsx`

The map is now shown full-screen behind the bottom sheet, so the embedded `DriverNavigationMap` inside the card must be removed. The fixed action footer's bottom position must also change since `DriverTabs` is gone.

- [ ] **Step 1: Remove map import and rendering from CurrentJobCard**

In `components/driver/CurrentJobCard.tsx`, make these changes:

1. Remove the import for `DriverNavigationMap`:
   - Remove line: `import { DriverNavigationMap } from './DriverNavigationMap';`

2. Remove `useDriverLocation` import and usage:
   - Remove line: `import { useDriverLocation } from '../../hooks/useDriverLocation';`
   - Remove line: `import { resolveLocationCoordinates } from '../../services/locationService';`
   - Remove `const driverLocation = useDriverLocation(ride);`
   - Remove `const pickupCoords = useMemo(...)` block
   - Remove `const destCoords = useMemo(...)` block

3. Remove the map rendering block (the `<div className="max-h-[35vh]...">` wrapper and `<DriverNavigationMap ... />` inside it).

4. Change the fixed action footer's bottom from `calc(4rem + env(safe-area-inset-bottom, 0px))` to `env(safe-area-inset-bottom, 0px)` since there's no more DriverTabs.

5. Change the card's `pb-[96px]` to `pb-[80px]` since the action footer is now closer to the bottom.

- [ ] **Step 2: Verify the card renders without map**

Run: `npx tsc --noEmit components/driver/CurrentJobCard.tsx 2>&1 | head -20`

- [ ] **Step 3: Commit**

```bash
git add components/driver/CurrentJobCard.tsx
git commit -m "refactor(driver): remove embedded map from CurrentJobCard — map is now background"
```

---

### Task 7: Modify `CurrentJobCardMerged` — Remove Embedded Map

**Files:**
- Modify: `components/driver/CurrentJobCardMerged.tsx`

Same treatment as Task 6 — remove the embedded map since it's now the background.

- [ ] **Step 1: Remove map from CurrentJobCardMerged**

In `components/driver/CurrentJobCardMerged.tsx`:

1. Remove the `DriverNavigationMap` import and `MapStop` type import:
   - Remove: `import { DriverNavigationMap, type MapStop } from './DriverNavigationMap';`

2. Remove the `useDriverLocation` and `resolveLocationCoordinates` imports and usages:
   - Remove: `import { useDriverLocation } from '../../hooks/useDriverLocation';`
   - Remove: `import { resolveLocationCoordinates } from '../../services/locationService';`
   - Remove: `const driverLocation = useDriverLocation(ride);`
   - Remove: `const currentTargetCoords = useMemo(...)` block
   - Remove: `const mapStops = useMemo(...)` block
   - Keep `const currentTargetName` — it's used elsewhere

3. Remove the map rendering block: the `<div className="overflow-hidden rounded-2xl">` wrapper containing `<DriverNavigationMap ... />`.

4. Change the fixed action footer bottom from `calc(4rem + env(safe-area-inset-bottom, 0px))` to `env(safe-area-inset-bottom, 0px)`.

5. Change card's `pb-[96px]` to `pb-[80px]`.

- [ ] **Step 2: Verify no TypeScript errors**

Run: `npx tsc --noEmit components/driver/CurrentJobCardMerged.tsx 2>&1 | head -20`

- [ ] **Step 3: Commit**

```bash
git add components/driver/CurrentJobCardMerged.tsx
git commit -m "refactor(driver): remove embedded map from CurrentJobCardMerged"
```

---

### Task 8: Refactor `DriverPortal` — Wire Everything Together

**Files:**
- Modify: `components/DriverPortal.tsx`

This is the main integration task. Replace the old layout with: compact header + map background + bottom sheet.

- [ ] **Step 1: Update imports in DriverPortal.tsx**

Replace old imports with new components:

```typescript
// REMOVE these imports:
// import { DriverHeader } from './driver/DriverHeader';
// import { DriverTabs } from './driver/DriverTabs';

// ADD these imports:
import { DriverHeaderCompact } from './driver/DriverHeaderCompact';
import { DriverBottomSheet } from './driver/DriverBottomSheet';
import { DriverMapBackground } from './driver/DriverMapBackground';
import { ProfileDrawer } from './driver/ProfileDrawer';
import type { SnapPoint } from './driver/hooks/useBottomSheet';
```

- [ ] **Step 2: Add new state variables**

Add after the existing state declarations:

```typescript
const [showProfileDrawer, setShowProfileDrawer] = useState(false);
const [sheetSnap, setSheetSnap] = useState<SnapPoint>('half');
```

Add new memoized handlers:

```typescript
const handleOpenProfileDrawer = useCallback(() => setShowProfileDrawer(true), []);
const handleCloseProfileDrawer = useCallback(() => setShowProfileDrawer(false), []);
```

- [ ] **Step 3: Compute map props from current ride state**

Add after the existing memoized values:

```typescript
// Map background props derived from active ride
const mapPickupCoords = useMemo(() => {
    if (!myCurrentRide) return null;
    return locations.find(l => l.name === myCurrentRide.pickup) || null;
}, [myCurrentRide, locations]);

const mapDestCoords = useMemo(() => {
    if (!myCurrentRide) return null;
    return locations.find(l => l.name === myCurrentRide.destination) || null;
}, [myCurrentRide, locations]);

const isOnTrip = myCurrentRide?.status === 'ON_TRIP';
```

- [ ] **Step 4: Replace the return JSX**

Replace the entire return block (from `return (` to the final `);`) with the new layout:

```tsx
return (
    <div className="min-h-screen min-h-[100dvh] bg-gray-100 relative overflow-hidden">
        <LoadingOverlay loadingAction={loadingAction} />

        {/* Compact Header — z-20 */}
        <DriverHeaderCompact
            driverName={driverInfo.name}
            gpsStatus={driverInfo.gpsStatus}
            vehicleAssignment={vehicleAssignment}
            currentDriverId={currentDriverId}
            onOpenProfile={handleOpenProfileDrawer}
            onOpenVehicleSwitch={handleOpenVehicleSwitch}
        />

        {/* Full-screen Map Background — z-0 */}
        <DriverMapBackground
            driverCoords={driverCoords}
            pickupCoords={mapPickupCoords ? { lat: mapPickupCoords.lat, lng: mapPickupCoords.lng } : null}
            destCoords={mapDestCoords ? { lat: mapDestCoords.lat, lng: mapDestCoords.lng } : null}
            pickupName={myCurrentRide?.pickup}
            destName={myCurrentRide?.destination}
            isOnTrip={isOnTrip}
            snapPoint={sheetSnap}
        />

        {/* Bottom Sheet — z-10 */}
        <DriverBottomSheet
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            isOnline={isOnline}
            onToggleOnline={handleToggleOnline}
            requestsCount={pendingRides.length + (myCurrentRide ? 1 : 0)}
            historyCount={historyRides.length}
            snapPoint={sheetSnap}
            onSnapChange={setSheetSnap}
        >
            {/* REQUESTS VIEW */}
            {viewMode === 'REQUESTS' && (
                <div className="flex flex-col min-h-full">
                    {myCurrentRide && (
                        <CurrentJobBanner ride={myCurrentRide} currentTime={currentTime} />
                    )}
                    {myCurrentRide ? (
                        <div className="flex-1">
                            {myCurrentRide.isMerged && (myCurrentRide.segments?.length ?? 0) > 0 ? (
                                <CurrentJobCardMerged
                                    ride={myCurrentRide}
                                    loadingAction={loadingAction}
                                    onAdvanceStep={advanceMergedProgress}
                                    onComplete={completeMergedRide}
                                    onOpenChat={handleOpenChat}
                                    vehicleAssignment={vehicleAssignment}
                                    locations={locations}
                                />
                            ) : (
                                <CurrentJobCard
                                    ride={myCurrentRide}
                                    loadingAction={loadingAction}
                                    onPickUp={pickUpGuest}
                                    onComplete={completeRide}
                                    onOpenChat={handleOpenChat}
                                    onCall={handleOpenChat}
                                    vehicleAssignment={vehicleAssignment}
                                    locations={locations}
                                />
                            )}
                        </div>
                    ) : !isOnline ? (
                        <div className="flex-1 flex flex-col items-center justify-center gap-4 px-6 py-12">
                            <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center">
                                <WifiOff size={36} className="text-gray-400" />
                            </div>
                            <div className="text-center">
                                <p className="text-lg font-bold text-gray-700 mb-1">{t('driver_offline_state_title')}</p>
                                <p className="text-sm text-gray-400">{t('driver_offline_state_desc')}</p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex-1 divide-y divide-gray-100 pb-4">
                            {mergeSuggestion && (
                                <MergeSuggestionCard
                                    suggestion={mergeSuggestion}
                                    onAccept={acceptMerge}
                                    onReject={rejectMerge}
                                    isMerging={isMerging}
                                />
                            )}
                            {pendingRides.length === 0 ? (
                                <EmptyState
                                    icon={Zap}
                                    title={t('driver_waiting_requests')}
                                    description={t('driver_new_requests_desc')}
                                />
                            ) : (
                                pendingRides.map((ride) => (
                                    <RideRequestCard
                                        key={ride.id}
                                        ride={ride}
                                        currentTime={currentTime}
                                        loadingAction={loadingAction}
                                        onAccept={acceptRide}
                                        vehicleAssignment={vehicleAssignment}
                                    />
                                ))
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* HISTORY VIEW */}
            {viewMode === 'HISTORY' && (
                <div className="pb-4">
                    {historyRides.length === 0 ? (
                        <EmptyState
                            icon={History}
                            title={t('driver_no_history')}
                            description={t('driver_history_desc')}
                            iconColor="text-gray-400"
                        />
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {historyRides.slice(0, historyLimit).map(ride => (
                                <HistoryRideCard key={ride.id} ride={ride} vehicleAssignment={vehicleAssignment} />
                            ))}
                            {historyRides.length > historyLimit && (
                                <button
                                    type="button"
                                    onClick={handleLoadMore}
                                    className="w-full py-3 text-xs font-semibold text-emerald-600 bg-white border-t border-gray-100 flex items-center justify-center gap-2 touch-manipulation active:bg-emerald-50 min-h-[44px]"
                                >
                                    <ChevronDown size={14} />
                                    {t('driver_load_more') || 'Load more'} ({historyRides.length - historyLimit} {t('driver_remaining') || 'remaining'})
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </DriverBottomSheet>

        {/* FAB — Create Manual Ride */}
        {!myCurrentRide && viewMode === 'REQUESTS' && (
            <button
                type="button"
                onClick={handleOpenCreateModal}
                className="fixed right-4 z-30 w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl shadow-2xl flex items-center justify-center text-white border-2 border-white/50 touch-manipulation active:scale-95 transition-transform"
                style={{
                    bottom: `calc(${sheetSnap === 'collapsed' ? '18%' : sheetSnap === 'half' ? '53%' : '88%'} + 1rem)`,
                    boxShadow: '0 12px 32px -4px rgba(16, 185, 129, 0.45)',
                    transition: 'bottom 300ms cubic-bezier(0.25, 1, 0.5, 1)',
                }}
                title={t('driver_create_new_ride')}
                aria-label={t('driver_create_new_ride')}
            >
                <Plus size={28} strokeWidth={3} />
            </button>
        )}

        {/* Profile Drawer — z-40 */}
        <ProfileDrawer
            isOpen={showProfileDrawer}
            onClose={handleCloseProfileDrawer}
            driverName={driverInfo.name}
            driverRating={driverInfo.rating}
            schedules={schedules}
            onLogout={onLogout}
            onOpenProfile={() => {
                handleCloseProfileDrawer();
                handleOpenProfile();
            }}
        />

        {/* Vehicle Switch Sheet */}
        {showVehicleSwitchSheet && currentDriverActualId && (
            <VehicleSwitchSheet
                isOpen={showVehicleSwitchSheet}
                onClose={handleCloseVehicleSwitch}
                driverId={currentDriverActualId}
                currentAssignment={vehicleAssignment}
                onAssignmentChange={handleAssignmentChange}
            />
        )}

        {/* Profile Modal */}
        {showProfileModal && currentDriverActualId && (
            <DriverProfileModal
                driverId={currentDriverActualId}
                currentLastName={(driverInfo.name || '').replace(/^Mr\.\s*/i, '').trim() || driverInfo.name || ''}
                vehicleAssignment={vehicleAssignment}
                onVehicleAssignmentChange={handleAssignmentChange}
                onClose={handleCloseProfile}
                onSuccess={refreshDriverInfo}
            />
        )}

        {/* Create Ride Modal */}
        <CreateRideModal
            isOpen={showCreateModal}
            isCreating={isCreatingRide}
            rideData={manualRideData}
            locations={locations}
            onClose={handleCloseCreateModal}
            onDataChange={setManualRideData}
            onSubmit={handleCreateManualRide}
        />

        {/* Chat Widget */}
        {myCurrentRide && showChat && (() => {
            const rooms = myCurrentRide.roomNumber?.includes('+')
                ? myCurrentRide.roomNumber.split('+').map(r => r.trim())
                : [myCurrentRide.roomNumber];
            const activeRoom = chatRoomNumber && rooms.includes(chatRoomNumber)
                ? chatRoomNumber
                : rooms[0];

            if (rooms.length > 1 && !chatRoomNumber) {
                return (
                    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={handleCloseChat}>
                        <div
                            className="w-full max-w-md bg-white rounded-t-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] animate-in slide-in-from-bottom duration-300"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3" />
                            <h3 className="font-bold text-base text-gray-900 mb-3">{t('driver_chat_select_guest')}</h3>
                            <div className="space-y-2">
                                {rooms.map(room => (
                                    <button
                                        key={room}
                                        onClick={() => setChatRoomNumber(room)}
                                        className="w-full text-left px-4 py-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 active:bg-amber-200 border border-amber-200 font-semibold text-amber-900 touch-manipulation active:scale-[0.98] transition-all min-h-[48px]"
                                    >
                                        {t('driver_chat_room_label').replace('{room}', room)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                );
            }

            return (
                <ServiceChat
                    serviceType="BUGGY"
                    roomNumber={activeRoom}
                    label={rooms.length > 1
                        ? `${t('driver_chat_room_label').replace('{room}', activeRoom!)}`
                        : `Guest Room ${activeRoom}`}
                    autoOpen={true}
                    userRole="staff"
                    onClose={() => {
                        if (rooms.length > 1) {
                            setChatRoomNumber(null);
                        } else {
                            handleCloseChat();
                        }
                    }}
                    fullScreen={true}
                />
            );
        })()}
    </div>
);
```

- [ ] **Step 5: Remove unused import `ScheduleSection`**

The `ScheduleSection` import is no longer needed in DriverPortal since it moved to ProfileDrawer. Remove:
```typescript
// Remove: import { ScheduleSection } from './driver/ScheduleSection';
```

Also remove the `ScheduleSection` usage from both the offline state and the requests list — it's now in the ProfileDrawer.

- [ ] **Step 6: Verify the full portal compiles**

Run: `npx tsc --noEmit components/DriverPortal.tsx 2>&1 | head -30`

Fix any remaining type errors.

- [ ] **Step 7: Commit**

```bash
git add components/DriverPortal.tsx
git commit -m "feat(driver): wire new layout — compact header + map bg + bottom sheet + profile drawer"
```

---

### Task 9: Visual Testing & Polish

**Files:**
- Possibly modify: `components/driver/DriverBottomSheet.tsx`, `components/driver/DriverMapBackground.tsx`, `components/DriverPortal.tsx`

- [ ] **Step 1: Start dev server and test**

Run: `npm run dev`

Open browser at `http://localhost:8007/driver` and test:

1. Header is compact, single row, ~48px
2. Map shows full-screen behind content
3. Bottom sheet has drag handle and 3 snap points work
4. Online/offline toggle works in sheet header
5. Tab switching (Requests/History) works
6. Avatar tap opens profile drawer
7. Vehicle selector on header works
8. FAB button follows sheet position
9. Chat widget still works
10. All modals (create ride, vehicle switch, profile) still work

- [ ] **Step 2: Fix any visual issues found**

Common issues to check:
- Bottom sheet overlapping header
- Map tiles not loading (check Leaflet CDN)
- Touch conflicts between map and sheet drag
- Safe area insets on iPhone (notch + home indicator)
- FAB position tracking sheet correctly

- [ ] **Step 3: Commit fixes**

```bash
git add -A
git commit -m "fix(driver): polish bottom sheet + map layout after visual testing"
```

---

### Task 10: Build Verification

- [ ] **Step 1: Run TypeScript type check**

Run: `npx tsc --noEmit 2>&1 | head -30`

Expected: No errors

- [ ] **Step 2: Run production build**

Run: `npm run build 2>&1 | tail -20`

Expected: Build succeeds with no errors

- [ ] **Step 3: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix(driver): resolve build errors from mobile UX redesign"
```
