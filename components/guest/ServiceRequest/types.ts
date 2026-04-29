// ─── Extracted from root types.ts ────────────────────────────────────────────
// Source: types.ts — MenuItem, ServiceRequest
// Do NOT import these from root types.ts inside this module; use this file.
// Root types.ts will re-export from here in a future cleanup step.

import type { User } from '../../../types';

// ─── Shared helper ────────────────────────────────────────────────────────────

export interface ContentTranslation {
  [langCode: string]: { [field: string]: string };
}

// ─── Service Type ─────────────────────────────────────────────────────────────

export type ServiceType =
  | 'DINING'
  | 'SPA'
  | 'POOL'
  | 'BUTLER'
  | 'HOUSEKEEPING'
  | 'BUGGY'
  | 'EXTEND_STAY';

// ─── QR Location ─────────────────────────────────────────────────────────────

/** Data encoded in QR codes placed at tables/shelves/kiosks around the resort. */
export interface QrLocationData {
  /** Unique identifier, e.g. "pool-bar-t3" */
  locationId: string;
  /** Human-readable name, e.g. "Pool Bar - Table 3" */
  locationName: string;
  /** Optional area hint so staff know the zone */
  area?: string;
}

// ─── Data Interfaces ──────────────────────────────────────────────────────────

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  /** 'Dining' | 'Spa' | 'Pool' | 'Butler' */
  category: string;
  description: string;
  translations?: ContentTranslation;
}

export interface ServiceRequest {
  id: string;
  type: ServiceType;
  status: string;
  details: string;
  items?: MenuItem[];
  roomNumber: string;
  timestamp: number;
  confirmedAt?: number;
  assignedAt?: number;
  pickedUpAt?: number;
  arrivingAt?: number;
  completedAt?: number;
  rating?: number;
  feedback?: string;
  newCheckOutDate?: string;
  guestCount?: number;
  notes?: string;
  /** Location identified via QR scan (table, kiosk, shelf, etc.) */
  qrLocation?: QrLocationData;
  /** Whether this ride was merged with another */
  isMerged?: boolean;
  /** If this is a satellite ride, points to the base ride id */
  mergedIntoId?: string;
}

// ─── Module Props ─────────────────────────────────────────────────────────────

export interface ServiceRequestProps {
  type: 'DINING' | 'SPA' | 'POOL' | 'BUTLER';
  user: User;
  onBack: () => void;
}
