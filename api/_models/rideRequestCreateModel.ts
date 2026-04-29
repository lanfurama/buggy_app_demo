// Creates a new ride request with per-room cap guard (max 3 active rides per room)
import pool from '../_config/database.js';
import type { RideRequest } from './rideRequestModel.js';
import { ROOM_RIDE_CAP } from './rideRequestRoomCapModel.js';

export async function create(
  rideRequest: Omit<RideRequest, 'id' | 'created_at' | 'updated_at'> & { allow_split?: boolean }
): Promise<RideRequest> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Robust handling of room_number and guest_name (prevent TypeError on .trim() if passed as number)
    const rawRoom = rideRequest.room_number ? String(rideRequest.room_number).trim() : '';
    // DB column is NOT NULL — generate a walk-in ID when no room provided
    const roomNumber = rawRoom || `WI-${Date.now().toString(36)}`;
    const guestName = rideRequest.guest_name ? String(rideRequest.guest_name).trim() : 'Guest';
    const isSplit = !!rideRequest.allow_split;

    if (roomNumber) {
      // Serialize concurrent requests for the same room to prevent race conditions
      await client.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [roomNumber]);

      const capCheck = await client.query(
        `SELECT COUNT(*) FROM ride_requests
         WHERE room_number = $1
           AND status NOT IN ('COMPLETED', 'IDLE', 'CANCELLED')`,
        [roomNumber]
      );
      const activeCount = parseInt(capCheck.rows[0].count, 10);

      // allow_split only bypasses cap up to a hard maximum (2x cap) to prevent abuse
      const HARD_MAX = ROOM_RIDE_CAP * 2;
      if (activeCount >= HARD_MAX) {
        await client.query('ROLLBACK');
        throw new Error(
          `ROOM_RIDE_LIMIT_REACHED:Room ${roomNumber} already has ` +
          `${activeCount} active buggy bookings (hard limit: ${HARD_MAX}). ` +
          `Please wait for a current ride to complete.`
        );
      }
      if (activeCount >= ROOM_RIDE_CAP && !isSplit) {
        await client.query('ROLLBACK');
        throw new Error(
          `ROOM_RIDE_LIMIT_REACHED:Room ${roomNumber} already has ` +
          `${activeCount} active buggy bookings (limit: ${ROOM_RIDE_CAP}). ` +
          `Please wait for a current ride to complete.`
        );
      }
    }

    const result = await client.query(
      `INSERT INTO ride_requests
         (guest_name, room_number, pickup, destination, status, timestamp,
          driver_id, eta, guest_count, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        guestName,
        roomNumber,
        rideRequest.pickup || 'Unknown',
        rideRequest.destination || 'TBD',
        rideRequest.status || 'SEARCHING',
        rideRequest.timestamp || Date.now(),
        rideRequest.driver_id || null,
        rideRequest.eta || null,
        rideRequest.guest_count || 1,
        rideRequest.notes || null,
      ]
    );

    await client.query('COMMIT');
    return result.rows[0];
  } catch (err) {
    await client.query('ROLLBACK');
    // Log the error for backend debugging
    console.error('[rideRequestCreateModel.create] Error creating ride request:', err);
    throw err;
  } finally {
    client.release();
  }
}
