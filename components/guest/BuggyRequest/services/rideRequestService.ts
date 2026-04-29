// ─── Ride Request Write Operations ───────────────────────────────────────────
// Extracted from services/dataService.ts — guest-facing write path.
// Functions: requestRide, cancelRide, getRoomActiveCount
import { apiClient } from '../../../../services/apiClient';
import type { RideRequest } from '../types';
import { mapRide } from './rideQueryService';

/** Create a new ride request (guest → SEARCHING). */
export const requestRide = async (
  guestName: string,
  roomNumber: string,
  pickup: string,
  destination: string,
  guestCount = 1,
  notes?: string,
  allowSplit?: boolean,
): Promise<RideRequest> => {
  const db = await apiClient.post<any>('/ride-requests', {
    guest_name: guestName,
    room_number: roomNumber,
    pickup,
    destination,
    status: 'SEARCHING',
    timestamp: Date.now(),
    guest_count: guestCount,
    notes: notes ?? null,
    allow_split: allowSplit ?? false,
  });
  return mapRide(db);
};

/** Cancel (delete) a ride by id. */
export const cancelRide = async (rideId: string): Promise<void> => {
  await apiClient.delete(`/ride-requests/${rideId}`);
};

/** Cancel all active rides for a room (handles split requests in one call). */
export const cancelAllRidesForRoom = async (roomNumber: string): Promise<number> => {
  const result = await apiClient.delete<{ deleted: number }>(`/ride-requests/room/${roomNumber}/all-active`);
  return result.deleted;
};

/** Return active ride count + cap info for a room. Fails open (0 count) on error. */
export const getRoomActiveCount = async (
  roomNumber: string,
): Promise<{ roomNumber: string; activeCount: number; limit: number; remaining: number }> => {
  try {
    return await apiClient.get(`/ride-requests/room/${roomNumber}/active-count`);
  } catch {
    return { roomNumber, activeCount: 0, limit: 3, remaining: 3 };
  }
};
