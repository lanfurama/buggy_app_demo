export interface DashboardStats {
    activeGuests: number;
    pendingDining: number;
    pendingSpa: number;
    pendingPool: number;
    pendingButler: number;
    activeBuggies: number;
    searchingBuggies: number;
    onTripBuggies: number;
    /** All-time completed buggy trips (lifetime in dataset). */
    completedBuggies: number;
    /** Buggy trips completed within the selected analytics period. */
    buggyCompletedInPeriod: number;
    /** Non-buggy service requests completed in period (dining, spa, pool, butler, etc.). */
    servicesCompletedInPeriod: number;
    buggyCancelledInPeriod: number;
    /** Pending service + buggy queue (searching). */
    totalOpenWorkload: number;
    totalRevenue: number;
    recentActivity: ActivityItem[];
}

export interface ActivityItem {
    id: string;
    type: 'DINING' | 'SPA' | 'BUGGY' | 'POOL' | 'BUTLER';
    roomNumber: string;
    details: string;
    status: string;
    timestamp: number;
}

export interface DriverStat {
    driver_id: string;
    driver_name: string;
    performance_score: number;
    total_rides: number;
    avg_rating: number;
    avg_response_time: number;
    avg_trip_time?: number;
    rating_count?: number;
}

export interface DeptServiceStat {
    department: 'DINING' | 'SPA' | 'POOL' | 'BUTLER';
    totalHandled: number;
    totalPending: number;
    avgResponseTime: number; // ms — from PENDING to CONFIRMED
    avgCompletionTime: number; // ms — from CONFIRMED to COMPLETED
    completionRate: number; // 0-100
}

export type DriverPeriod = 'day' | 'week' | 'month';

export type DashboardTimeMode = 'preset' | 'custom';

/** How KPI copy + insights describe the active window. */
export type DashboardRangeMeta =
    | { kind: 'preset'; period: DriverPeriod }
    | { kind: 'custom'; fromYmd: string; toYmd: string };

export const DEFAULT_STATS: DashboardStats = {
    activeGuests: 0,
    pendingDining: 0,
    pendingSpa: 0,
    pendingPool: 0,
    pendingButler: 0,
    activeBuggies: 0,
    searchingBuggies: 0,
    onTripBuggies: 0,
    completedBuggies: 0,
    buggyCompletedInPeriod: 0,
    servicesCompletedInPeriod: 0,
    buggyCancelledInPeriod: 0,
    totalOpenWorkload: 0,
    totalRevenue: 0,
    recentActivity: [],
};
