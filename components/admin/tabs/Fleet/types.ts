export type RangeType = 'today' | '7days' | 'month' | 'custom';

export interface FilterState {
  range: RangeType;
  from: string;
  to: string;
}

export interface RidesOverTimeData {
  labels: string[];
  data: number[];
}

export interface WaitTimePeriod {
  label: string;
  avgMinutes: number;
}

export interface AvgWaitTimeData {
  avgWaitMinutes: number;
  byPeriod: WaitTimePeriod[];
}

export interface DriverStat {
  driverId: number;
  driverName: string;
  totalRides: number;
  completedRides: number;
  cancelledRides: number;
  avgWaitTime: number;
  onTimeRate: number;
  avgRidesPerHour: number;
}

export interface DriverPerformanceData {
  drivers: DriverStat[];
}

export interface FleetStatusBreakdown {
  status: 'active' | 'idle' | 'offline';
  count: number;
}

export interface FleetStatusData {
  total: number;
  active: number;
  idle: number;
  offline: number;
  breakdown: FleetStatusBreakdown[];
}

export interface ReportState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}
