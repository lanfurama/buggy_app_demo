# ReceptionPortal Refactor - Clean Architecture

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Break the 5726-line monolithic `ReceptionPortal.tsx` into a clean modular architecture under `components/ReceptionPortal/`, with separated hooks, views, and sub-components for maintainability.

**Architecture:** Extract 3 view modes (Buggy Dispatch, Reports, Performance) into standalone view components. Extract business logic into custom hooks (data fetching, auto-assign, map, guest cache, reports). Extract UI sections (fleet header, pending rides list, driver list, modals) into focused sub-components. The root `ReceptionPortal.tsx` becomes a thin shell (~200 lines) that composes hooks + views.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Tailwind CSS

**Existing extractions already done:** Mobile components (`ReceptionPortal/mobile/`), utility functions (`ReceptionPortal/utils/`), `LeafletFallbackMap`, `CreateRideModal`, `FleetDriverVehicleAssignmentPanel`.

---

## File Structure

```
components/
  ReceptionPortal.tsx                  # Thin shell (~200 lines) - compose hooks + route views
  ReceptionPortal/
    types.ts                           # All local interfaces & types
    hooks/
      useFleetData.ts                  # rides, users, locations, serviceRequests + polling
      useFleetConfig.ts                # fleetConfig state + localStorage
      useAutoAssign.ts                 # auto-assign logic + countdown + interval
      useMapManager.ts                 # Google Maps init, markers, bounds
      useGuestInfoCache.ts             # guest info lookup by room
      useReportFilters.ts              # report period/date/driver filter state + data fetching
      usePerformanceFilters.ts         # performance period/driver filter state + data fetching
      useModalManager.ts               # centralized modal open/close state
    views/
      BuggyDispatchView.tsx            # Main dispatch layout (fleet header + 3-col grid)
      ReportsView.tsx                  # Reports filters + stats + table
      PerformanceView.tsx              # Performance filters + table
    components/
      FleetHeader.tsx                  # Title, status badges, action buttons
      FleetStatsGrid.tsx               # 5-card dashboard stats
      PendingRidesList.tsx             # Pending rides column with pagination
      DriverListPanel.tsx              # Driver list/map toggle + driver cards
      CompletedRidesList.tsx           # Recent completed rides column
      RideDetailModal.tsx              # Ride detail + actions modal
      ManualAssignModal.tsx            # Manual driver assignment modal
      FleetSettingsModal.tsx           # Fleet config modal
      AIAssignmentModal.tsx            # AI assignment modal + progress
      ServiceAIAssignmentModal.tsx     # Service AI assignment modal
      PortalHeader.tsx                 # Top header bar (non-embedded)
      ViewModeTabs.tsx                 # BUGGY/REPORTS/PERFORMANCE tab nav
    utils/                             # (already exists - locationUtils, rideHelpers, driverUtils, mergeRideUtils)
    mobile/                            # (already exists - MobileFAB, MobileBottomTabBar, etc.)
    LeafletFallbackMap.tsx             # (already exists)
```

---

## Task 1: Extract local types to `ReceptionPortal/types.ts`

**Files:**
- Create: `components/ReceptionPortal/types.ts`

- [ ] **Step 1: Create the types file**

```typescript
// components/ReceptionPortal/types.ts
import { RideRequest, User, Location, ServiceRequest } from '../../types';

export type ViewMode = 'BUGGY' | 'REPORTS' | 'PERFORMANCE';
export type DriverViewMode = 'LIST' | 'MAP';
export type DriverFilter = 'ALL' | 'AVAILABLE' | 'BUSY';
export type LocationFilterType = 'ALL' | 'RESTAURANT' | 'FACILITY';

export interface FleetConfig {
  maxWaitTimeBeforeAutoAssign: number; // seconds
  autoAssignEnabled: boolean;
}

export interface AIAssignment {
  driver: User;
  ride: RideRequest;
  cost: number;
  isChainTrip?: boolean;
  pickupLat?: number;
  pickupLng?: number;
  destinationLat?: number;
  destinationLng?: number;
}

export interface AIAssignmentData {
  status: 'analyzing' | 'matching' | 'completed' | 'error';
  pendingRides: RideRequest[];
  onlineDrivers: User[];
  assignments: AIAssignment[];
  errorMessage?: string;
}

export interface AIAssignmentProgress {
  isProcessing: boolean;
  processedCount: number;
  totalCount: number;
  currentRideId: string | null;
  results: Array<{ rideId: string; driverName: string; success: boolean }>;
}

export interface ServiceAIAssignmentData {
  status: 'analyzing' | 'matching' | 'completed' | 'error';
  pendingServices: ServiceRequest[];
  onlineStaff: User[];
  assignments: Array<{ staff: User; service: ServiceRequest; cost: number }>;
  errorMessage?: string;
}

export interface LocationModalState {
  isOpen: boolean;
  type: 'pickup' | 'destination' | null;
}

export interface NewRideData {
  roomNumber: string;
  pickup: string;
  destination: string;
  guestName: string;
  guestCount: number;
  notes: string;
}

export type ReportPeriod = 'day' | 'week' | 'month' | 'custom';
export type PerformancePeriod = 'day' | 'week' | 'month';

export interface GuestInfo {
  last_name: string;
  villa_type?: string | null;
}
```

- [ ] **Step 2: Verify the file compiles**

Run: `npx tsc --noEmit components/ReceptionPortal/types.ts 2>&1 | grep -c error`
Expected: 0 errors (or only pre-existing errors unrelated to this file)

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/types.ts
git commit -m "refactor(reception): extract local types to ReceptionPortal/types.ts"
```

---

## Task 2: Extract `useFleetData` hook

**Files:**
- Create: `components/ReceptionPortal/hooks/useFleetData.ts`
- Reference: `ReceptionPortal.tsx:132-137, 544-670` (state declarations + refreshData + polling)

This hook manages the core data arrays (rides, users, locations, serviceRequests, resortCenter) and adaptive polling.

- [ ] **Step 1: Create the hook file**

```typescript
// components/ReceptionPortal/hooks/useFleetData.ts
import { useState, useCallback } from 'react';
import {
  getRides,
  getRidesSync,
  getUsers,
  getUsersSync,
  getLocations,
  getServiceRequests,
  getActiveResortUiConfig,
} from '../../../services/dataService';
import { useAdaptivePolling } from '../../../hooks/useAdaptivePolling';
import { RideRequest, User, Location, ServiceRequest } from '../../../types';
import { RESORT_CENTER } from '../../../constants';

export function useFleetData() {
  const [rides, setRides] = useState<RideRequest[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [resortCenter, setResortCenter] = useState<Location>(RESORT_CENTER);

  const refreshData = useCallback(async () => {
    try {
      const [freshRides, freshUsers, freshLocations, freshServiceRequests] =
        await Promise.all([
          getRides().catch(() => getRidesSync()),
          getUsers().catch(() => getUsersSync()),
          getLocations(),
          getServiceRequests(),
        ]);
      setRides(freshRides);
      setUsers(freshUsers);
      setLocations(freshLocations);
      setServiceRequests(freshServiceRequests);
    } catch (error) {
      console.error('Failed to refresh data:', error);
      try {
        setRides(getRidesSync());
        setUsers(getUsersSync());
      } catch {}
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    await refreshData();
    try {
      const uiConfig = await getActiveResortUiConfig();
      if (uiConfig?.mapCenter) {
        setResortCenter(prev => ({
          ...prev,
          latitude: uiConfig.mapCenter.lat,
          longitude: uiConfig.mapCenter.lng,
        }));
      }
    } catch {}
  }, [refreshData]);

  useAdaptivePolling(refreshData);

  return {
    rides,
    setRides,
    users,
    setUsers,
    locations,
    serviceRequests,
    setServiceRequests,
    resortCenter,
    refreshData,
    loadInitialData,
  };
}
```

- [ ] **Step 2: Verify the file compiles**

Run: `npx tsc --noEmit 2>&1 | grep "useFleetData" | head -5`
Expected: No new errors

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/hooks/useFleetData.ts
git commit -m "refactor(reception): extract useFleetData hook for data + polling"
```

---

## Task 3: Extract `useFleetConfig` hook

**Files:**
- Create: `components/ReceptionPortal/hooks/useFleetConfig.ts`
- Reference: `ReceptionPortal.tsx:142-147` (fleet config state)

- [ ] **Step 1: Create the hook file**

```typescript
// components/ReceptionPortal/hooks/useFleetConfig.ts
import { useState } from 'react';
import { FleetConfig } from '../types';

const DEFAULT_CONFIG: FleetConfig = {
  maxWaitTimeBeforeAutoAssign: 300,
  autoAssignEnabled: true,
};

export function useFleetConfig() {
  const [fleetConfig, setFleetConfig] = useState<FleetConfig>(DEFAULT_CONFIG);
  const [showFleetSettings, setShowFleetSettings] = useState(false);

  return {
    fleetConfig,
    setFleetConfig,
    showFleetSettings,
    setShowFleetSettings,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add components/ReceptionPortal/hooks/useFleetConfig.ts
git commit -m "refactor(reception): extract useFleetConfig hook"
```

---

## Task 4: Extract `useGuestInfoCache` hook

**Files:**
- Create: `components/ReceptionPortal/hooks/useGuestInfoCache.ts`
- Reference: `ReceptionPortal.tsx:221-224, 679-810` (guest cache state + 2 useEffects for lookup)

- [ ] **Step 1: Create the hook file**

```typescript
// components/ReceptionPortal/hooks/useGuestInfoCache.ts
import { useState, useEffect, useRef, useCallback } from 'react';
import { apiClient } from '../../../services/apiClient';
import { RideRequest } from '../../../types';
import { GuestInfo } from '../types';

export function useGuestInfoCache(rides: RideRequest[]) {
  const [guestInfoCache, setGuestInfoCache] = useState<Record<string, GuestInfo>>({});
  const guestInfoCacheRef = useRef(guestInfoCache);
  guestInfoCacheRef.current = guestInfoCache;

  // Load guest info for active rides
  useEffect(() => {
    const activeRides = rides.filter(
      (r) => r.status !== 'COMPLETED' && r.status !== 'CANCELLED' && r.roomNumber,
    );
    const roomsToFetch = activeRides
      .map((r) => r.roomNumber)
      .filter((room) => room && !guestInfoCacheRef.current[room]);

    const uniqueRooms = [...new Set(roomsToFetch)];
    if (uniqueRooms.length === 0) return;

    uniqueRooms.forEach(async (room) => {
      try {
        const response = await apiClient.get(`/users/room/${room}`);
        if (response?.user) {
          setGuestInfoCache((prev) => ({
            ...prev,
            [room]: {
              last_name: response.user.last_name || response.user.lastName || '',
              villa_type: response.user.villa_type || response.user.villaType || null,
            },
          }));
        }
      } catch {}
    });
  }, [rides]);

  const lookupGuestByRoom = useCallback(
    async (roomNumber: string): Promise<GuestInfo | null> => {
      if (!roomNumber) return null;
      if (guestInfoCacheRef.current[roomNumber]) {
        return guestInfoCacheRef.current[roomNumber];
      }
      try {
        const response = await apiClient.get(`/users/room/${roomNumber}`);
        if (response?.user) {
          const info: GuestInfo = {
            last_name: response.user.last_name || response.user.lastName || '',
            villa_type: response.user.villa_type || response.user.villaType || null,
          };
          setGuestInfoCache((prev) => ({ ...prev, [roomNumber]: info }));
          return info;
        }
      } catch {}
      return null;
    },
    [],
  );

  return { guestInfoCache, lookupGuestByRoom };
}
```

- [ ] **Step 2: Commit**

```bash
git add components/ReceptionPortal/hooks/useGuestInfoCache.ts
git commit -m "refactor(reception): extract useGuestInfoCache hook"
```

---

## Task 5: Extract `useReportFilters` hook

**Files:**
- Create: `components/ReceptionPortal/hooks/useReportFilters.ts`
- Reference: `ReceptionPortal.tsx:226-233, 317-352` (report state + load effect)

- [ ] **Step 1: Create the hook file**

```typescript
// components/ReceptionPortal/hooks/useReportFilters.ts
import { useState, useEffect, useCallback } from 'react';
import {
  getHistoricalRideReports,
  getReportStatistics,
  exportRidesToCSV,
  ReportStatistics,
} from '../../../services/dataService';
import { RideRequest, User, UserRole } from '../../../types';
import { ReportPeriod } from '../types';

export function useReportFilters(viewMode: string, users: User[]) {
  const [reportRides, setReportRides] = useState<RideRequest[]>([]);
  const [reportStats, setReportStats] = useState<ReportStatistics | null>(null);
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('day');
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [reportDriverId, setReportDriverId] = useState('');
  const [isLoadingReports, setIsLoadingReports] = useState(false);

  const buildParams = useCallback(() => {
    const params: any = {};
    if (reportPeriod === 'custom') {
      if (reportStartDate) params.startDate = reportStartDate;
      if (reportEndDate) params.endDate = reportEndDate;
    } else {
      params.period = reportPeriod;
    }
    if (reportDriverId) params.driverId = reportDriverId;
    return params;
  }, [reportPeriod, reportStartDate, reportEndDate, reportDriverId]);

  const loadReports = useCallback(async () => {
    setIsLoadingReports(true);
    try {
      const params = buildParams();
      const [ridesData, statsData] = await Promise.all([
        getHistoricalRideReports(params),
        getReportStatistics(params),
      ]);
      setReportRides(ridesData);
      setReportStats(statsData);
    } catch (error) {
      console.error('Failed to load reports:', error);
    } finally {
      setIsLoadingReports(false);
    }
  }, [buildParams]);

  // Auto-load when switching to REPORTS view
  useEffect(() => {
    if (viewMode === 'REPORTS') {
      loadReports();
    }
  }, [viewMode, reportPeriod, reportStartDate, reportEndDate, reportDriverId]);

  const handleExportCSV = useCallback(async () => {
    try {
      const params = buildParams();
      await exportRidesToCSV(params);
    } catch (error) {
      console.error('Failed to export CSV:', error);
    }
  }, [buildParams]);

  const drivers = users.filter((u) => u.role === UserRole.DRIVER);

  return {
    reportRides,
    reportStats,
    reportPeriod,
    setReportPeriod,
    reportStartDate,
    setReportStartDate,
    reportEndDate,
    setReportEndDate,
    reportDriverId,
    setReportDriverId,
    isLoadingReports,
    loadReports,
    handleExportCSV,
    drivers,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add components/ReceptionPortal/hooks/useReportFilters.ts
git commit -m "refactor(reception): extract useReportFilters hook"
```

---

## Task 6: Extract `usePerformanceFilters` hook

**Files:**
- Create: `components/ReceptionPortal/hooks/usePerformanceFilters.ts`
- Reference: `ReceptionPortal.tsx:235-239, 354-400` (performance state + load effect)

- [ ] **Step 1: Create the hook file**

```typescript
// components/ReceptionPortal/hooks/usePerformanceFilters.ts
import { useState, useEffect, useCallback } from 'react';
import {
  getDriverPerformanceStats,
  DriverPerformanceStats,
} from '../../../services/dataService';
import { User, UserRole } from '../../../types';
import { PerformancePeriod } from '../types';

export function usePerformanceFilters(viewMode: string, users: User[]) {
  const [driverPerformanceStats, setDriverPerformanceStats] = useState<DriverPerformanceStats[]>([]);
  const [performancePeriod, setPerformancePeriod] = useState<PerformancePeriod>('week');
  const [performanceDriverId, setPerformanceDriverId] = useState('');
  const [isLoadingPerformance, setIsLoadingPerformance] = useState(false);

  const loadPerformance = useCallback(async () => {
    setIsLoadingPerformance(true);
    try {
      const params: any = { period: performancePeriod };
      if (performanceDriverId) params.driverId = performanceDriverId;
      const stats = await getDriverPerformanceStats(params);
      setDriverPerformanceStats(stats);
    } catch (error) {
      console.error('Failed to load performance:', error);
    } finally {
      setIsLoadingPerformance(false);
    }
  }, [performancePeriod, performanceDriverId]);

  useEffect(() => {
    if (viewMode === 'PERFORMANCE') {
      loadPerformance();
    }
  }, [viewMode, performancePeriod, performanceDriverId]);

  const drivers = users.filter((u) => u.role === UserRole.DRIVER);

  return {
    driverPerformanceStats,
    performancePeriod,
    setPerformancePeriod,
    performanceDriverId,
    setPerformanceDriverId,
    isLoadingPerformance,
    loadPerformance,
    drivers,
  };
}
```

- [ ] **Step 2: Commit**

```bash
git add components/ReceptionPortal/hooks/usePerformanceFilters.ts
git commit -m "refactor(reception): extract usePerformanceFilters hook"
```

---

## Task 7: Extract `useAutoAssign` hook

**Files:**
- Create: `components/ReceptionPortal/hooks/useAutoAssign.ts`
- Reference: `ReceptionPortal.tsx:205-219, 592-670, 1070-1100, 1587-2040` (auto-assign state, countdown, interval, handleAutoAssign)

This is the most complex extraction. It contains the AI cost-based assignment algorithm, the auto-assign interval, and countdown state.

- [ ] **Step 1: Read the full auto-assign logic from ReceptionPortal.tsx**

Read lines 1587-2040 to capture the complete `handleAutoAssign` function. Also read lines 1070-1100 for the interval setup and 592-670 for the countdown/time effects.

- [ ] **Step 2: Create the hook file**

Extract the `handleAutoAssign` callback, the auto-assign interval, the countdown state, and the `currentTime` state into `useAutoAssign.ts`. The hook receives `rides`, `users`, `locations`, `fleetConfig`, `setRides`, `setUsers` as parameters (to avoid circular dependencies).

The actual implementation must be copied verbatim from `ReceptionPortal.tsx:1587-2040` for `handleAutoAssign`. This step requires reading the original code and copying it exactly.

```typescript
// components/ReceptionPortal/hooks/useAutoAssign.ts
import { useState, useRef, useEffect, useCallback } from 'react';
import { RideRequest, User, Location } from '../../../types';
import { FleetConfig, AIAssignmentData, AIAssignmentProgress } from '../types';
// ... import assignment cost functions, dataService calls used in handleAutoAssign

export function useAutoAssign(
  rides: RideRequest[],
  users: User[],
  locations: Location[],
  fleetConfig: FleetConfig,
  setRides: React.Dispatch<React.SetStateAction<RideRequest[]>>,
  setUsers: React.Dispatch<React.SetStateAction<User[]>>,
) {
  const [showAIAssignment, setShowAIAssignment] = useState(false);
  const [aiAssignmentData, setAIAssignmentData] = useState<AIAssignmentData | null>(null);
  const [aiAssignmentProgress, setAIAssignmentProgress] = useState<AIAssignmentProgress>({
    isProcessing: false,
    processedCount: 0,
    totalCount: 0,
    currentRideId: null,
    results: [],
  });
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [autoAssignCountdown, setAutoAssignCountdown] = useState<number | null>(null);
  const lastAutoAssignRef = useRef<number>(0);
  const handleAutoAssignRef = useRef<((isAutoTriggered: boolean) => Promise<void>) | null>(null);
  const ridesRef = useRef<RideRequest[]>([]);
  const fleetConfigRef = useRef(fleetConfig);

  // Sync refs
  useEffect(() => { ridesRef.current = rides; }, [rides]);
  useEffect(() => { fleetConfigRef.current = fleetConfig; }, [fleetConfig]);

  // Current time tick (every 1s)
  useEffect(() => {
    const t = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // PASTE the full handleAutoAssign useCallback from ReceptionPortal.tsx:1587-2040 here.
  // It is ~450 lines. Copy it verbatim.
  const handleAutoAssign = useCallback(async (isAutoTriggered: boolean) => {
    // ... (copy from original)
  }, [rides, users, locations, fleetConfig]);

  useEffect(() => { handleAutoAssignRef.current = handleAutoAssign; }, [handleAutoAssign]);

  // Auto-assign interval (every 5s)
  useEffect(() => {
    if (!fleetConfig.autoAssignEnabled) return;
    const interval = setInterval(() => {
      handleAutoAssignRef.current?.(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [fleetConfig.autoAssignEnabled]);

  // Countdown calculation
  useEffect(() => {
    // PASTE countdown logic from ReceptionPortal.tsx:601-670
  }, [rides, users, fleetConfig.maxWaitTimeBeforeAutoAssign, fleetConfig.autoAssignEnabled]);

  return {
    showAIAssignment,
    setShowAIAssignment,
    aiAssignmentData,
    setAIAssignmentData,
    aiAssignmentProgress,
    setAIAssignmentProgress,
    currentTime,
    autoAssignCountdown,
    handleAutoAssign,
  };
}
```

**Important:** This step requires reading `ReceptionPortal.tsx` lines 1587-2040 and 601-670 to copy the exact logic. The code is too large to include fully in this plan but must be copied verbatim.

- [ ] **Step 3: Verify compilation**

Run: `npx tsc --noEmit 2>&1 | grep "useAutoAssign" | head -5`

- [ ] **Step 4: Commit**

```bash
git add components/ReceptionPortal/hooks/useAutoAssign.ts
git commit -m "refactor(reception): extract useAutoAssign hook with AI assignment logic"
```

---

## Task 8: Extract `useMapManager` hook

**Files:**
- Create: `components/ReceptionPortal/hooks/useMapManager.ts`
- Reference: `ReceptionPortal.tsx:149-157, 817-1060` (map state + Google Maps init + markers update + resort marker)

- [ ] **Step 1: Read lines 817-1060 from ReceptionPortal.tsx for the full map effects**

- [ ] **Step 2: Create the hook**

```typescript
// components/ReceptionPortal/hooks/useMapManager.ts
import { useState, useRef, useEffect } from 'react';
import { User, RideRequest, Location } from '../../../types';
import { DriverViewMode, DriverFilter } from '../types';
import {
  resolveDriverCoordinates as resolveDriverCoordinatesUtil,
} from '../utils/driverUtils';

export function useMapManager(
  driverViewMode: DriverViewMode,
  driverFilter: DriverFilter,
  users: User[],
  rides: RideRequest[],
  resortCenter: Location,
) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<any>(null);
  const [markers, setMarkers] = useState<any[]>([]);
  const resortMarkerRef = useRef<any>(null);
  const [mapError, setMapError] = useState(
    !((import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY ||
      (import.meta as any).env?.VITE_API_KEY ||
      (typeof process !== 'undefined' && process.env?.API_KEY)),
  );

  // PASTE Google Maps script init from ReceptionPortal.tsx:817-880
  useEffect(() => {
    // ... (copy from original)
  }, [driverViewMode, mapError]);

  // PASTE markers update from ReceptionPortal.tsx:880-1023
  useEffect(() => {
    // ... (copy from original)
  }, [users, rides, mapInstance, driverViewMode, mapError, driverFilter]);

  // PASTE resort center marker from ReceptionPortal.tsx:1023-1060
  useEffect(() => {
    // ... (copy from original)
  }, [resortCenter, mapInstance, mapError]);

  return { mapRef, mapInstance, mapError };
}
```

**Important:** Copy the 3 map-related useEffects verbatim from the original file.

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/hooks/useMapManager.ts
git commit -m "refactor(reception): extract useMapManager hook for Google Maps"
```

---

## Task 9: Extract hooks barrel export

**Files:**
- Create: `components/ReceptionPortal/hooks/index.ts`

- [ ] **Step 1: Create barrel export**

```typescript
// components/ReceptionPortal/hooks/index.ts
export { useFleetData } from './useFleetData';
export { useFleetConfig } from './useFleetConfig';
export { useAutoAssign } from './useAutoAssign';
export { useMapManager } from './useMapManager';
export { useGuestInfoCache } from './useGuestInfoCache';
export { useReportFilters } from './useReportFilters';
export { usePerformanceFilters } from './usePerformanceFilters';
```

- [ ] **Step 2: Commit**

```bash
git add components/ReceptionPortal/hooks/index.ts
git commit -m "refactor(reception): add hooks barrel export"
```

---

## Task 10: Extract `ReportsView` component

**Files:**
- Create: `components/ReceptionPortal/views/ReportsView.tsx`
- Reference: `ReceptionPortal.tsx:5325-5547` (Reports JSX block)

- [ ] **Step 1: Read lines 5325-5547 from ReceptionPortal.tsx**

- [ ] **Step 2: Create the view component**

The component receives all report state from `useReportFilters` as props.

```typescript
// components/ReceptionPortal/views/ReportsView.tsx
import React from 'react';
import {
  BarChart3, Download, Search, Loader2, Star, Clock, Users, Car,
} from 'lucide-react';
import { RideRequest, User } from '../../../types';
import { ReportStatistics } from '../../../services/dataService';
import { ReportPeriod } from '../types';

interface ReportsViewProps {
  reportRides: RideRequest[];
  reportStats: ReportStatistics | null;
  reportPeriod: ReportPeriod;
  setReportPeriod: (p: ReportPeriod) => void;
  reportStartDate: string;
  setReportStartDate: (d: string) => void;
  reportEndDate: string;
  setReportEndDate: (d: string) => void;
  reportDriverId: string;
  setReportDriverId: (id: string) => void;
  isLoadingReports: boolean;
  loadReports: () => Promise<void>;
  handleExportCSV: () => Promise<void>;
  drivers: User[];
}

const ReportsView: React.FC<ReportsViewProps> = ({
  // ...destructure all props
  // PASTE the full JSX from ReceptionPortal.tsx:5325-5547
}) => {
  return (
    <div className="space-y-6">
      {/* PASTE JSX verbatim from original, replacing state references with props */}
    </div>
  );
};

export default ReportsView;
```

- [ ] **Step 3: Verify compilation**

- [ ] **Step 4: Commit**

```bash
git add components/ReceptionPortal/views/ReportsView.tsx
git commit -m "refactor(reception): extract ReportsView component"
```

---

## Task 11: Extract `PerformanceView` component

**Files:**
- Create: `components/ReceptionPortal/views/PerformanceView.tsx`
- Reference: `ReceptionPortal.tsx:5550-5700`

- [ ] **Step 1: Read lines 5550-5700 from ReceptionPortal.tsx**

- [ ] **Step 2: Create the view component**

Same pattern as ReportsView - receives all performance state as props from `usePerformanceFilters`.

```typescript
// components/ReceptionPortal/views/PerformanceView.tsx
import React from 'react';
import { TrendingUp, Award, Star, Clock, Loader2 } from 'lucide-react';
import { User } from '../../../types';
import { DriverPerformanceStats } from '../../../services/dataService';
import { PerformancePeriod } from '../types';

interface PerformanceViewProps {
  driverPerformanceStats: DriverPerformanceStats[];
  performancePeriod: PerformancePeriod;
  setPerformancePeriod: (p: PerformancePeriod) => void;
  performanceDriverId: string;
  setPerformanceDriverId: (id: string) => void;
  isLoadingPerformance: boolean;
  loadPerformance: () => Promise<void>;
  drivers: User[];
}

const PerformanceView: React.FC<PerformanceViewProps> = (props) => {
  // PASTE JSX from ReceptionPortal.tsx:5550-5700
  return (
    <div className="space-y-6">
      {/* ... */}
    </div>
  );
};

export default PerformanceView;
```

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/views/PerformanceView.tsx
git commit -m "refactor(reception): extract PerformanceView component"
```

---

## Task 12: Extract `FleetHeader` component

**Files:**
- Create: `components/ReceptionPortal/components/FleetHeader.tsx`
- Reference: `ReceptionPortal.tsx:2443-2560` (fleet header with title, status, action buttons)

- [ ] **Step 1: Read lines 2443-2560**

- [ ] **Step 2: Create the component**

```typescript
// components/ReceptionPortal/components/FleetHeader.tsx
import React from 'react';
import { Car, Settings, RefreshCw, Plus, AlertCircle, Users } from 'lucide-react';

interface FleetHeaderProps {
  pendingCount: number;
  onlineDrivers: number;
  hideCreate: boolean;
  onCreateRide: () => void;
  onOpenSettings: () => void;
  onRefresh: () => Promise<void>;
}

const FleetHeader: React.FC<FleetHeaderProps> = ({
  pendingCount, onlineDrivers, hideCreate,
  onCreateRide, onOpenSettings, onRefresh,
}) => {
  // PASTE JSX from original lines 2443-2560
  return (
    <div className="mb-4 px-2 md:px-4 py-2 md:py-3 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
      {/* ... */}
    </div>
  );
};

export default FleetHeader;
```

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/components/FleetHeader.tsx
git commit -m "refactor(reception): extract FleetHeader component"
```

---

## Task 13: Extract `FleetStatsGrid` component

**Files:**
- Create: `components/ReceptionPortal/components/FleetStatsGrid.tsx`
- Reference: `ReceptionPortal.tsx:2570-2750` (5-card dashboard stats grid)

- [ ] **Step 1: Read the stats grid section from ReceptionPortal**

- [ ] **Step 2: Create the component**

```typescript
// components/ReceptionPortal/components/FleetStatsGrid.tsx
import React from 'react';
import { AlertCircle, Users, CheckCircle, MapPin, Car } from 'lucide-react';

interface FleetStatsGridProps {
  pendingRequests: number;
  onlineDrivers: number;
  offlineDrivers: number;
  activeRides: number;
  completedToday: number;
  totalDrivers: number;
}

const FleetStatsGrid: React.FC<FleetStatsGridProps> = (props) => {
  // PASTE stats grid JSX from original
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 md:gap-3 px-2 md:px-4 mb-4 md:mb-6">
      {/* ... */}
    </div>
  );
};

export default FleetStatsGrid;
```

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/components/FleetStatsGrid.tsx
git commit -m "refactor(reception): extract FleetStatsGrid component"
```

---

## Task 14: Extract `PendingRidesList` component

**Files:**
- Create: `components/ReceptionPortal/components/PendingRidesList.tsx`
- Reference: Pending rides column in the 3-column grid (~lines 2800-3200)

- [ ] **Step 1: Read the pending rides column JSX from ReceptionPortal**

- [ ] **Step 2: Create the component**

Receives: `rides` (filtered to pending), `users`, `guestInfoCache`, pagination state, and callbacks for detail/assign/cancel actions.

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/components/PendingRidesList.tsx
git commit -m "refactor(reception): extract PendingRidesList component"
```

---

## Task 15: Extract `DriverListPanel` component

**Files:**
- Create: `components/ReceptionPortal/components/DriverListPanel.tsx`
- Reference: Driver list/map column in the 3-column grid (~lines 3200-4200)

- [ ] **Step 1: Read the driver panel JSX from ReceptionPortal**

- [ ] **Step 2: Create the component**

Receives: `users`, `rides`, `driverViewMode`, `driverFilter`, map ref, and callbacks for toggling driver status.

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/components/DriverListPanel.tsx
git commit -m "refactor(reception): extract DriverListPanel component"
```

---

## Task 16: Extract `CompletedRidesList` component

**Files:**
- Create: `components/ReceptionPortal/components/CompletedRidesList.tsx`
- Reference: Completed rides column in the 3-column grid (~lines 4200-4500)

- [ ] **Step 1: Read the completed rides column JSX**

- [ ] **Step 2: Create component** — shows last 5 completed rides with driver name, room, times.

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/components/CompletedRidesList.tsx
git commit -m "refactor(reception): extract CompletedRidesList component"
```

---

## Task 17: Extract modal components

**Files:**
- Create: `components/ReceptionPortal/components/RideDetailModal.tsx`
- Create: `components/ReceptionPortal/components/ManualAssignModal.tsx`
- Create: `components/ReceptionPortal/components/FleetSettingsModal.tsx`
- Create: `components/ReceptionPortal/components/AIAssignmentModal.tsx`
- Create: `components/ReceptionPortal/components/ServiceAIAssignmentModal.tsx`
- Reference: `ReceptionPortal.tsx:5059-5157` (detail), `5159-5322` (manual assign), fleet settings, AI modals

- [ ] **Step 1: Read each modal section from ReceptionPortal**

Read relevant line ranges for each modal.

- [ ] **Step 2: Create RideDetailModal.tsx**

```typescript
interface RideDetailModalProps {
  ride: RideRequest;
  users: User[];
  guestInfoCache: Record<string, GuestInfo>;
  onClose: () => void;
  onEndRide: (rideId: string) => void;
  onPickupGuest: (rideId: string) => void;
  onCancelRide: (rideId: string) => void;
  onAssign: (ride: RideRequest) => void;
}
```

- [ ] **Step 3: Create ManualAssignModal.tsx**

```typescript
interface ManualAssignModalProps {
  ride: RideRequest;
  users: User[];
  rides: RideRequest[];
  onClose: () => void;
  onAssign: (rideId: string, driverId: string) => Promise<void>;
}
```

- [ ] **Step 4: Create FleetSettingsModal.tsx**

```typescript
interface FleetSettingsModalProps {
  config: FleetConfig;
  onChange: (config: FleetConfig) => void;
  onClose: () => void;
}
```

- [ ] **Step 5: Create AIAssignmentModal.tsx and ServiceAIAssignmentModal.tsx**

- [ ] **Step 6: Commit all modals**

```bash
git add components/ReceptionPortal/components/RideDetailModal.tsx \
       components/ReceptionPortal/components/ManualAssignModal.tsx \
       components/ReceptionPortal/components/FleetSettingsModal.tsx \
       components/ReceptionPortal/components/AIAssignmentModal.tsx \
       components/ReceptionPortal/components/ServiceAIAssignmentModal.tsx
git commit -m "refactor(reception): extract all modal components"
```

---

## Task 18: Extract `PortalHeader` and `ViewModeTabs` components

**Files:**
- Create: `components/ReceptionPortal/components/PortalHeader.tsx`
- Create: `components/ReceptionPortal/components/ViewModeTabs.tsx`
- Reference: `ReceptionPortal.tsx:2272-2343` (header), `2361-2403` (tabs)

- [ ] **Step 1: Create PortalHeader.tsx**

```typescript
interface PortalHeaderProps {
  user: User;
  viewMode: ViewMode;
  rides: RideRequest[];
  users: User[];
  soundEnabled: boolean;
  onSoundToggle: (enabled: boolean) => void;
  onLogout: () => void;
}
```

- [ ] **Step 2: Create ViewModeTabs.tsx**

```typescript
interface ViewModeTabsProps {
  viewMode: ViewMode;
  onChangeMode: (mode: ViewMode) => void;
}
```

- [ ] **Step 3: Commit**

```bash
git add components/ReceptionPortal/components/PortalHeader.tsx \
       components/ReceptionPortal/components/ViewModeTabs.tsx
git commit -m "refactor(reception): extract PortalHeader and ViewModeTabs"
```

---

## Task 19: Compose `BuggyDispatchView`

**Files:**
- Create: `components/ReceptionPortal/views/BuggyDispatchView.tsx`

This view composes the extracted sub-components into the 3-column dispatch layout.

- [ ] **Step 1: Create BuggyDispatchView.tsx**

```typescript
// components/ReceptionPortal/views/BuggyDispatchView.tsx
import React from 'react';
import FleetHeader from '../components/FleetHeader';
import FleetStatsGrid from '../components/FleetStatsGrid';
import PendingRidesList from '../components/PendingRidesList';
import DriverListPanel from '../components/DriverListPanel';
import CompletedRidesList from '../components/CompletedRidesList';
import RideDetailModal from '../components/RideDetailModal';
import ManualAssignModal from '../components/ManualAssignModal';
import FleetSettingsModal from '../components/FleetSettingsModal';
import AIAssignmentModal from '../components/AIAssignmentModal';
// ... types and props

interface BuggyDispatchViewProps {
  // All props needed to compose the dispatch view
  // from useFleetData, useFleetConfig, useAutoAssign, useMapManager, useGuestInfoCache
}

const BuggyDispatchView: React.FC<BuggyDispatchViewProps> = (props) => {
  return (
    <>
      <FleetHeader {...headerProps} />
      <FleetStatsGrid {...statsProps} />
      {/* 3-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-4 px-2 md:px-4">
        <div className="lg:col-span-4">
          <PendingRidesList {...pendingProps} />
        </div>
        <div className="lg:col-span-5">
          <DriverListPanel {...driverProps} />
        </div>
        <div className="lg:col-span-3">
          <CompletedRidesList {...completedProps} />
        </div>
      </div>
      {/* Modals */}
      {showDetail && <RideDetailModal {...detailProps} />}
      {showAssign && <ManualAssignModal {...assignProps} />}
      {showSettings && <FleetSettingsModal {...settingsProps} />}
      {showAI && <AIAssignmentModal {...aiProps} />}
    </>
  );
};

export default BuggyDispatchView;
```

- [ ] **Step 2: Commit**

```bash
git add components/ReceptionPortal/views/BuggyDispatchView.tsx
git commit -m "refactor(reception): compose BuggyDispatchView from extracted components"
```

---

## Task 20: Rewrite `ReceptionPortal.tsx` as thin shell

**Files:**
- Modify: `components/ReceptionPortal.tsx` (rewrite from 5726 lines to ~200 lines)

- [ ] **Step 1: Back up the original file**

```bash
cp components/ReceptionPortal.tsx components/ReceptionPortal.tsx.backup
```

- [ ] **Step 2: Rewrite ReceptionPortal.tsx**

```typescript
// components/ReceptionPortal.tsx
import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { ViewMode } from './ReceptionPortal/types';
import {
  useFleetData,
  useFleetConfig,
  useAutoAssign,
  useMapManager,
  useGuestInfoCache,
  useReportFilters,
  usePerformanceFilters,
} from './ReceptionPortal/hooks';
import { useVehicleCapacity } from './guest/BuggyRequest/hooks/useVehicleCapacity';
import PortalHeader from './ReceptionPortal/components/PortalHeader';
import ViewModeTabs from './ReceptionPortal/components/ViewModeTabs';
import BuggyDispatchView from './ReceptionPortal/views/BuggyDispatchView';
import ReportsView from './ReceptionPortal/views/ReportsView';
import PerformanceView from './ReceptionPortal/views/PerformanceView';
import { MobileBottomTabBar, MobileStatusBar, MobileFAB } from './ReceptionPortal/mobile';

interface ReceptionPortalProps {
  onLogout: () => void;
  user: User;
  embedded?: boolean;
  embeddedFleetTab?: 'create' | 'monitor';
}

const ReceptionPortal: React.FC<ReceptionPortalProps> = ({
  onLogout,
  user,
  embedded = false,
  embeddedFleetTab,
}) => {
  const maxVehicleCapacity = useVehicleCapacity();
  const [viewMode, setViewMode] = useState<ViewMode>('BUGGY');
  const [soundEnabled, setSoundEnabled] = useState(() =>
    localStorage.getItem('reception_sound_enabled') !== 'false',
  );
  const [driverViewMode, setDriverViewMode] = useState<'LIST' | 'MAP'>('LIST');
  const [driverFilter, setDriverFilter] = useState<'ALL' | 'AVAILABLE' | 'BUSY'>('ALL');

  const fleetData = useFleetData();
  const fleetConfig = useFleetConfig();
  const autoAssign = useAutoAssign(
    fleetData.rides, fleetData.users, fleetData.locations,
    fleetConfig.fleetConfig, fleetData.setRides, fleetData.setUsers,
  );
  const mapManager = useMapManager(
    driverViewMode, driverFilter,
    fleetData.users, fleetData.rides, fleetData.resortCenter,
  );
  const guestCache = useGuestInfoCache(fleetData.rides);
  const reports = useReportFilters(viewMode, fleetData.users);
  const performance = usePerformanceFilters(viewMode, fleetData.users);

  // Load initial data
  useEffect(() => { fleetData.loadInitialData(); }, []);

  // Wake lock
  useEffect(() => {
    let wakeLock: any = null;
    const requestWakeLock = async () => {
      try { wakeLock = await (navigator as any).wakeLock?.request('screen'); } catch {}
    };
    requestWakeLock();
    const onVisibility = () => { if (document.visibilityState === 'visible') requestWakeLock(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => { wakeLock?.release(); document.removeEventListener('visibilitychange', onVisibility); };
  }, []);

  // Save sound preference
  useEffect(() => {
    localStorage.setItem('reception_sound_enabled', String(soundEnabled));
  }, [soundEnabled]);

  const isEmbeddedFleetSplit = Boolean(embedded && embeddedFleetTab);
  const showBuggyDispatch =
    embeddedFleetTab === 'monitor' ||
    (embeddedFleetTab !== 'create' && viewMode === 'BUGGY');

  return (
    <div className={`${embedded ? '' : 'min-h-screen'} bg-gray-100 flex flex-col font-sans`}>
      {!embedded && (
        <PortalHeader
          user={user}
          viewMode={viewMode}
          rides={fleetData.rides}
          users={fleetData.users}
          soundEnabled={soundEnabled}
          onSoundToggle={setSoundEnabled}
          onLogout={onLogout}
        />
      )}

      {!embedded && viewMode === 'BUGGY' && (
        <MobileStatusBar
          pendingCount={0 /* from rideHelpers */}
          onlineDrivers={0}
          completedToday={0}
        />
      )}

      <div className={`flex-1 ${embedded ? 'px-1 pb-3 sm:px-2 md:px-0' : 'p-4 md:p-6 pb-24 md:pb-6'} overflow-auto`}>
        <div className="space-y-3 md:space-y-4">
          {!isEmbeddedFleetSplit && (
            <ViewModeTabs viewMode={viewMode} onChangeMode={setViewMode} />
          )}

          {showBuggyDispatch && (
            <BuggyDispatchView
              {...fleetData}
              {...fleetConfig}
              {...autoAssign}
              {...guestCache}
              driverViewMode={driverViewMode}
              setDriverViewMode={setDriverViewMode}
              driverFilter={driverFilter}
              setDriverFilter={setDriverFilter}
              mapRef={mapManager.mapRef}
              mapError={mapManager.mapError}
              maxVehicleCapacity={maxVehicleCapacity}
              embedded={embedded}
              embeddedFleetTab={embeddedFleetTab}
            />
          )}

          {viewMode === 'REPORTS' && !isEmbeddedFleetSplit && (
            <ReportsView {...reports} />
          )}

          {viewMode === 'PERFORMANCE' && !isEmbeddedFleetSplit && (
            <PerformanceView {...performance} />
          )}
        </div>
      </div>

      {!embedded && <MobileBottomTabBar viewMode={viewMode} onChangeMode={setViewMode} />}
      {embedded && embeddedFleetTab && viewMode === 'BUGGY' && <MobileFAB />}
    </div>
  );
};

export default ReceptionPortal;
```

- [ ] **Step 3: Verify the app compiles**

Run: `npx tsc --noEmit 2>&1 | grep -c "ReceptionPortal"`
Expected: 0 new errors

- [ ] **Step 4: Run dev server and test manually**

Run: `npm run dev`
Verify: Login as reception, check all 3 views work, check embedded mode in supervisor Fleet tab.

- [ ] **Step 5: Remove backup file**

```bash
rm components/ReceptionPortal.tsx.backup
```

- [ ] **Step 6: Commit**

```bash
git add components/ReceptionPortal.tsx \
       components/ReceptionPortal/
git commit -m "refactor(reception): rewrite ReceptionPortal as thin shell composing modular hooks + views

Broke 5726-line monolith into:
- 7 custom hooks (data, config, auto-assign, map, guest cache, reports, performance)
- 3 view components (BuggyDispatch, Reports, Performance)
- 10+ extracted sub-components (header, stats, lists, modals)
- Shared types file

Main component is now ~200 lines."
```

---

## Task 21: Verify no regressions

- [ ] **Step 1: Type check**

Run: `npx tsc --noEmit 2>&1 | tail -5`

- [ ] **Step 2: Run tests**

Run: `npm run test:run`
Expected: All existing tests pass

- [ ] **Step 3: Build for production**

Run: `npm run build`
Expected: Build succeeds

- [ ] **Step 4: Manual smoke test**

Test these flows in the browser:
1. Login as reception → Buggy Dispatch shows pending rides, driver list, completed rides
2. Click "Tao chuyen" → Create ride modal opens and works
3. Switch to Reports tab → Reports load with filters
4. Switch to Performance tab → Performance stats load
5. Login as supervisor → Fleet tab → Monitor sub-tab shows embedded ReceptionPortal
6. Login as supervisor → Fleet tab → Create sub-tab shows create modal
7. Verify mobile layout works (resize browser to phone width)

- [ ] **Step 5: Final commit if any fixes needed**

```bash
git add -A
git commit -m "fix(reception): address regression fixes from refactor"
```
