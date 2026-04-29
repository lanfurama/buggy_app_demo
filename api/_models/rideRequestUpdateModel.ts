// Handles update() and delete() for ride_requests; delegates field building to rideUpdateFieldBuilder
import pool from '../_config/database.js';
import type { RideRequest } from './rideRequestModel.js';
import { buildRideUpdateFields } from '../_utils/rideUpdateFieldBuilder.js';

async function getById(id: number): Promise<RideRequest | null> {
  const result = await pool.query(
    `SELECT r.*, u.last_name as driver_name
     FROM ride_requests r
     LEFT JOIN users u ON r.driver_id = u.id
     WHERE r.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

export async function update(
  id: number,
  rideRequest: Partial<Omit<RideRequest, 'id' | 'created_at' | 'updated_at'>>
): Promise<RideRequest | null> {
  const currentRide = await getById(id);
  if (!currentRide) return null;

  const { fields, values, paramCount } = buildRideUpdateFields(rideRequest as any, currentRide);

  if (fields.length === 0) return getById(id);

  values.push(id);
  const result = await pool.query(
    `UPDATE ride_requests SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    values
  );
  return result.rows[0] || null;
}

export async function delete_(id: number): Promise<boolean> {
  const result = await pool.query(
    `UPDATE ride_requests SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND status NOT IN ('COMPLETED', 'CANCELLED')`,
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function deleteAllActiveByRoom(roomNumber: string): Promise<number> {
  const result = await pool.query(
    `UPDATE ride_requests SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP
     WHERE room_number = $1
       AND status NOT IN ('COMPLETED', 'IDLE', 'CANCELLED')`,
    [roomNumber]
  );
  return result.rowCount ?? 0;
}
