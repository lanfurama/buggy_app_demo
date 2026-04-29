import { RideRequest, User, Location, ServiceRequest } from '../../types';

export type ViewMode = 'BUGGY' | 'REPORTS' | 'PERFORMANCE';
export type DriverViewMode = 'LIST' | 'MAP';
export type DriverFilter = 'ALL' | 'AVAILABLE' | 'BUSY';
export type LocationFilterType = 'ALL' | 'RESTAURANT' | 'FACILITY';

export interface FleetConfig {
  maxWaitTimeBeforeAutoAssign: number; // seconds
  autoAssignEnabled: boolean;
}

/** Preset max-wait durations (minutes) for auto-assign threshold UI. */
export const MAX_WAIT_TIME_MINUTES_OPTIONS = [
  1, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30,
] as const;

const MAX_WAIT_TIME_SECONDS_SET = new Set(
  MAX_WAIT_TIME_MINUTES_OPTIONS.map((m) => m * 60),
);

/** Map legacy/arbitrary second values to the nearest allowed preset. */
export function snapMaxWaitSecondsToAllowed(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return MAX_WAIT_TIME_MINUTES_OPTIONS[1] * 60;
  }
  if (MAX_WAIT_TIME_SECONDS_SET.has(seconds)) return seconds;
  const allowed = [...MAX_WAIT_TIME_SECONDS_SET];
  return allowed.reduce((best, cur) =>
    Math.abs(cur - seconds) < Math.abs(best - seconds) ? cur : best,
  );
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
