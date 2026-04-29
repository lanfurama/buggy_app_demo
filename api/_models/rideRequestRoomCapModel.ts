// Queries for per-room ride cap enforcement (max 3 active rides per room)
import pool from '../_config/database.js';
import type { RideRequest } from './rideRequestModel.js';

export const ROOM_RIDE_CAP = 3;

/**
 * Returns the count of active (non-completed, non-cancelled) rides for a room.
 * Used to enforce the per-room cap of 3 concurrent bookings.
 */
export async function getActiveRideCountForRoom(roomNumber: string): Promise<number> {
  const result = await pool.query(
    `SELECT COUNT(*) FROM ride_requests
     WHERE room_number = $1
       AND status NOT IN ('COMPLETED', 'IDLE', 'CANCELLED')`,
    [roomNumber]
  );
  return parseInt(result.rows[0].count, 10);
}

/**
 * Returns all active (non-completed, non-cancelled) rides for a room,
 * ordered most-recent first. Used by the frontend status widget.
 */
export async function getActiveRidesForRoom(roomNumber: string): Promise<RideRequest[]> {
  const result = await pool.query(
    `SELECT r.*, u.last_name AS driver_name
     FROM ride_requests r
     LEFT JOIN users u ON r.driver_id = u.id
     WHERE r.room_number = $1
       AND r.status NOT IN ('COMPLETED', 'IDLE', 'CANCELLED')
     ORDER BY r.timestamp DESC`,
    [roomNumber]
  );
  return result.rows;
}
