// Read queries: getAll and getByRoomNumber for ride_requests table
import pool from '../_config/database.js';
import type { RideRequest } from './rideRequestModel.js';

export async function getAll(): Promise<RideRequest[]> {
  const result = await pool.query(`
    SELECT
      r.id, r.room_number, r.guest_name, r.guest_count, r.notes, r.timestamp,
      r.merged_into_id, r.assigned_timestamp, r.pick_timestamp, r.drop_timestamp,
      r.rating, r.feedback, r.created_at, r.updated_at,
      r.pickup, r.destination, r.eta, r.is_merged, r.segments,
      r.merged_progress, r.driver_id,
      r.status,
      u.last_name as driver_name
    FROM ride_requests r
    LEFT JOIN users u ON r.driver_id = u.id
    ORDER BY
      CASE
        WHEN r.status = 'SEARCHING' THEN 1
        WHEN r.status = 'ASSIGNED' THEN 2
        WHEN r.status = 'ARRIVING' THEN 3
        WHEN r.status = 'ON_TRIP' THEN 4
        ELSE 5
      END,
      r.timestamp DESC
    LIMIT 500
  `);
  return result.rows;
}

export async function getSharedRidesInfo(
  driverId: number,
  excludeRideId: number,
): Promise<{ totalGuests: number; sharedCount: number } | null> {
  const result = await pool.query(
    `SELECT COALESCE(SUM(guest_count), 0) AS total_guests, COUNT(*) AS shared_count
     FROM ride_requests
     WHERE driver_id = $1
       AND id != $2
       AND status IN ('ASSIGNED', 'ARRIVING', 'ON_TRIP')`,
    [driverId, excludeRideId]
  );
  const row = result.rows[0];
  const sharedCount = parseInt(row.shared_count, 10);
  if (sharedCount === 0) return null;
  return { totalGuests: parseInt(row.total_guests, 10), sharedCount };
}

export async function getByRoomNumber(roomNumber: string): Promise<RideRequest[]> {
  const result = await pool.query(`
    SELECT
      r.id, r.room_number, r.guest_name, r.guest_count, r.notes, r.timestamp,
      r.merged_into_id, r.assigned_timestamp, r.pick_timestamp, r.drop_timestamp,
      r.rating, r.feedback, r.created_at, r.updated_at,
      r.pickup, r.destination, r.eta, r.is_merged, r.segments,
      r.merged_progress, r.driver_id,
      r.status,
      u.last_name as driver_name
    FROM ride_requests r
    LEFT JOIN users u ON r.driver_id = u.id
    WHERE (
      r.room_number = $1
      OR r.room_number LIKE $1 || '+%'
      OR r.room_number LIKE '%+' || $1
    )
    ORDER BY r.timestamp DESC
  `, [roomNumber]);
  return result.rows;
}
