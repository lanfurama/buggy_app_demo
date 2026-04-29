// Active ride query: finds the current non-completed ride for a given room number
import pool from '../_config/database.js';
import type { RideRequest } from './rideRequestModel.js';

export async function getActiveByRoomNumber(roomNumber: string): Promise<RideRequest | null> {
  const result = await pool.query(`
    SELECT
      r.id, r.room_number, r.guest_name, r.guest_count, r.notes, r.timestamp,
      r.merged_into_id, r.assigned_timestamp, r.pick_timestamp, r.drop_timestamp,
      r.rating, r.feedback, r.created_at, r.updated_at,
      r.status, r.driver_id, r.pickup, r.destination, r.eta,
      r.is_merged, r.segments, r.merged_progress,
      u.last_name AS driver_name,
      v.vehicle_number
    FROM ride_requests r
    LEFT JOIN users u ON r.driver_id = u.id
    LEFT JOIN vehicles v ON v.assigned_driver_id::text = r.driver_id::text
    WHERE (
      r.room_number = $1
      OR r.room_number LIKE $1 || '+%'
      OR r.room_number LIKE '%+' || $1
    )
      AND r.status::text NOT IN ('COMPLETED', 'IDLE', 'CANCELLED')
    ORDER BY r.timestamp DESC LIMIT 1
  `, [roomNumber]);
  return result.rows[0] || null;
}
