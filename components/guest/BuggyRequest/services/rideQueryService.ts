// ─── Ride Query / Tracking Operations ────────────────────────────────────────
// Extracted from services/dataService.ts — guest-facing read + location path.
// Functions: getActiveRideForUser, getRideById, getDriversWithLocations
import { apiClient } from '../../../../services/apiClient';
import type { RideRequest } from '../types';
import { BuggyStatus } from '../types';
import type { User } from '../../../../types';

/** Helper: map raw DB ride row → RideRequest. */
export const mapRide = (r: any): RideRequest => {
  const ts =
    r.timestamp && typeof r.timestamp === 'number' && r.timestamp > 0
      ? r.timestamp
      : r.created_at
        ? new Date(r.created_at).getTime()
        : Date.now();
  return {
    id: r.id.toString(),
    guestName: r.guest_name ?? r.guestName ?? 'Guest',
    roomNumber: r.room_number ?? r.roomNumber,
    pickup: r.pickup,
    destination: r.destination,
    status: r.status as BuggyStatus,
    timestamp: ts,
    driverId: r.driver_id ? r.driver_id.toString() : undefined,
    eta: r.eta ?? undefined,
    confirmedAt: r.assigned_timestamp ? new Date(r.assigned_timestamp).getTime()
      : r.assigned_at ? new Date(r.assigned_at).getTime() : undefined,
    pickedUpAt: r.pick_timestamp ? new Date(r.pick_timestamp).getTime()
      : r.picked_up_at ? new Date(r.picked_up_at).getTime() : undefined,
    completedAt: r.drop_timestamp ? new Date(r.drop_timestamp).getTime()
      : r.completed_at ? new Date(r.completed_at).getTime() : undefined,
    rating: r.rating ?? undefined,
    feedback: r.feedback ?? undefined,
    guestCount: r.guest_count ?? 1,
    notes: r.notes ?? undefined,
    vehicleNumber: r.vehicle_number ?? undefined,
    isMerged: r.is_merged,
    segments: r.segments
      ? (typeof r.segments === 'string' ? JSON.parse(r.segments) : r.segments)
      : undefined,
    mergedProgress: r.merged_progress != null ? r.merged_progress : undefined,
    mergedIntoId: r.merged_into_id ? r.merged_into_id.toString() : undefined,
  };
};

/** Return the current active ride for a room, or undefined if none. */
export const getActiveRideForUser = async (
  roomNumber: string,
): Promise<RideRequest | undefined> => {
  try {
    const db = await apiClient
      .get<any>(`/ride-requests/room/${roomNumber}/active`)
      .catch((err: any) => {
        if (err?.message?.includes('404') || err?.message?.includes('not found')) return null;
        throw err;
      });
    return db ? mapRide(db) : undefined;
  } catch {
    return undefined;
  }
};

/** Fetch a single ride by id. */
export const getRideById = async (rideId: string): Promise<RideRequest | null> => {
  try {
    const db = await apiClient.get<any>(`/ride-requests/${rideId}`);
    return mapRide(db);
  } catch {
    return null;
  }
};

/** Fetch shared rides info for a driver (server-side aggregation). */
export const getSharedRidesInfo = async (
  driverId: string,
  excludeRideId: string,
): Promise<{ totalGuests: number; sharedCount: number } | null> => {
  try {
    const data = await apiClient.get<{ totalGuests: number; sharedCount: number }>(
      `/ride-requests/driver/${driverId}/shared?excludeRideId=${excludeRideId}`,
    );
    return data && data.sharedCount > 0 ? data : null;
  } catch {
    return null;
  }
};

/** Fetch a single user by id (used for driver name lookup). */
export const getUserById = async (userId: string): Promise<User | null> => {
  try {
    const u = await apiClient.get<any>(`/users/${userId}`);
    if (!u) return null;
    return {
      id: u.id.toString(),
      lastName: u.last_name ?? u.lastName ?? '',
      firstName: u.first_name ?? u.firstName ?? undefined,
      roomNumber: u.room_number,
      role: u.role,
      department: u.department,
      language: u.language,
    };
  } catch {
    return null;
  }
};

/** Fetch all drivers that have a current GPS position. */
export const getDriversWithLocations = async (): Promise<User[]> => {
  const rows = await apiClient.get<any[]>('/users/drivers/locations');
  return rows.map((u) => ({
    id: u.id.toString(),
    lastName: u.last_name ?? u.lastName ?? '',
    firstName: u.first_name ?? u.firstName ?? undefined,
    roomNumber: u.room_number,
    role: u.role,
    department: u.department,
    language: u.language,
    currentLat: u.current_lat ? parseFloat(u.current_lat) : undefined,
    currentLng: u.current_lng ? parseFloat(u.current_lng) : undefined,
    locationUpdatedAt: u.location_updated_at
      ? new Date(u.location_updated_at).getTime()
      : undefined,
    vehicleType: u.vehicle_type ?? undefined,
  }));
};
