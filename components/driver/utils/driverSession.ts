// Centralized helpers for reading the current driver's session from
// localStorage. Previously this logic was duplicated across 5+ hooks
// (useRideActions, useCreateRide, useDriverData) — drift here was already
// causing subtle bugs (different null-handling, different fallbacks).

const STORAGE_KEY = 'furama_user';

export interface DriverSessionUser {
  id?: number | string;
  roomNumber?: string;
  lastName?: string;
  [key: string]: unknown;
}

/**
 * Read and parse the current driver user from localStorage.
 * Returns null if the entry is missing or malformed (never throws).
 */
export function getDriverUser(): DriverSessionUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DriverSessionUser;
  } catch {
    return null;
  }
}

/**
 * Get the driver's primary user ID as a string (for API calls and lookups).
 * Returns null if missing/invalid — callers should treat this as "no session"
 * and refuse the action rather than guessing.
 */
export function getDriverId(): string | null {
  const user = getDriverUser();
  if (!user || user.id == null || user.id === '') return null;
  return String(user.id);
}
