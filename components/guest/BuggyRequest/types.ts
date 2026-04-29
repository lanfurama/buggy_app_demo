// ─── Extracted from root types.ts ────────────────────────────────────────────
// Source: types.ts — BuggyStatus, RouteSegment, RideRequest
// Do NOT import these from root types.ts inside this module; use this file.
// Root types.ts will re-export from here in a future cleanup step.

import type { User } from '../../../types';

// ─── Enums ────────────────────────────────────────────────────────────────────

export enum BuggyStatus {
  IDLE = 'IDLE',
  SEARCHING = 'SEARCHING',
  ASSIGNED = 'ASSIGNED',
  ARRIVING = 'ARRIVING',
  ON_TRIP = 'ON_TRIP',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

// ─── Data Interfaces ──────────────────────────────────────────────────────────

export interface RouteSegment {
  from: string;
  to: string;
  fromLat?: number;
  fromLng?: number;
  toLat?: number;
  toLng?: number;
  onBoard: Array<{ name: string; roomNumber: string; count: number }>;
}

export interface RideRequest {
  id: string;
  guestName: string;
  roomNumber: string;
  pickup: string;
  destination: string;
  status: BuggyStatus;
  timestamp: number;
  driverId?: string;
  eta?: number;
  rating?: number;
  feedback?: string;
  pickedUpAt?: number;
  completedAt?: number;
  confirmedAt?: number;
  guestCount?: number;
  notes?: string;
  isMerged?: boolean;
  segments?: RouteSegment[];
  /** Even = pick up at segment.from, odd = drop at segment.to */
  mergedProgress?: number;
  vehicleNumber?: string;
  /** ID of the base ride this was merged into */
  mergedIntoId?: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

/** Fallback capacity when vehicle data is unavailable. Actual value comes from useVehicleCapacity(). */
export const DEFAULT_VEHICLE_CAPACITY = 6;

// ─── Module Props ─────────────────────────────────────────────────────────────

export interface BuggyRequestProps {
  user: User;
  onBack: () => void;
}
