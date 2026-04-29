/**
 * Atomic merge of two SEARCHING ride requests into a single assigned ride.
 *
 * Runs inside a single DB transaction. Both rides are locked FOR UPDATE (ordered
 * by id to prevent deadlock when two drivers race on the same pair in reverse
 * order). If either ride is no longer SEARCHING or is already assigned, the
 * transaction is rolled back and a descriptive error is returned — so the
 * caller can react (e.g. refresh the list and show a toast).
 */

import pool from '../_config/database.js';
import type { RideRequest } from './rideRequestModel.js';

export interface MergeInput {
  baseRideId: number;
  otherRideId: number;
  driverId: number;
  merged: {
    roomNumber: string;
    guestName: string;
    guestCount: number;
    notes: string | null;
    pickup: string;
    destination: string;
    timestamp: number;
    segments: unknown; // serialized JSON of RouteSegment[]
    eta: number;
  };
}

export type MergeOutcome =
  | { success: true; baseRide: RideRequest; otherRide: RideRequest }
  | {
      success: false;
      code:
        | 'NOT_FOUND'
        | 'STATUS_CHANGED'
        | 'ALREADY_ASSIGNED'
        | 'SAME_ID'
        | 'DB_ERROR';
      message: string;
    };

export async function mergeAcceptAtomic(input: MergeInput): Promise<MergeOutcome> {
  const { baseRideId, otherRideId, driverId, merged } = input;

  if (baseRideId === otherRideId) {
    return { success: false, code: 'SAME_ID', message: 'Cannot merge a ride with itself' };
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Lock both rides in a deterministic order to avoid deadlocks
    const lockRes = await client.query(
      `SELECT id, status, driver_id, is_merged
         FROM ride_requests
        WHERE id = ANY($1::int[])
        ORDER BY id
        FOR UPDATE`,
      [[baseRideId, otherRideId]]
    );

    if (lockRes.rowCount !== 2) {
      await client.query('ROLLBACK');
      return {
        success: false,
        code: 'NOT_FOUND',
        message: 'One or both rides not found',
      };
    }

    // Validate both are still up for grabs
    for (const row of lockRes.rows) {
      if (row.status !== 'SEARCHING') {
        await client.query('ROLLBACK');
        return {
          success: false,
          code: 'STATUS_CHANGED',
          message: `Ride ${row.id} is no longer SEARCHING (now ${row.status})`,
        };
      }
      if (row.driver_id != null) {
        await client.query('ROLLBACK');
        return {
          success: false,
          code: 'ALREADY_ASSIGNED',
          message: `Ride ${row.id} is already assigned to another driver`,
        };
      }
    }

    // Match the existing pattern in rideUpdateFieldBuilder: stringify without
    // ::jsonb cast. pg auto-casts to jsonb columns; text columns store as-is.
    // Avoids production crash if column type is text instead of jsonb.
    const segmentsJson =
      merged.segments == null ? null : JSON.stringify(merged.segments);

    // Update the base ride — carries the full merged payload & driver assignment
    const baseUpdate = await client.query(
      `UPDATE ride_requests SET
          room_number = $1,
          guest_name = $2,
          guest_count = $3,
          notes = $4,
          pickup = $5,
          destination = $6,
          timestamp = $7,
          is_merged = TRUE,
          segments = $8,
          status = 'ARRIVING',
          driver_id = $9,
          eta = $10,
          assigned_timestamp = NOW(),
          updated_at = NOW()
        WHERE id = $11
        RETURNING *`,
      [
        merged.roomNumber,
        merged.guestName,
        merged.guestCount,
        merged.notes,
        merged.pickup,
        merged.destination,
        merged.timestamp,
        segmentsJson,
        driverId,
        merged.eta,
        baseRideId,
      ]
    );

    // Link the other ride to the base — guests polling by room still get status
    const otherUpdate = await client.query(
      `UPDATE ride_requests SET
          is_merged = TRUE,
          merged_into_id = $1,
          status = 'ARRIVING',
          driver_id = $2,
          assigned_timestamp = NOW(),
          updated_at = NOW()
        WHERE id = $3
        RETURNING *`,
      [baseRideId, driverId, otherRideId]
    );

    await client.query('COMMIT');

    return {
      success: true,
      baseRide: baseUpdate.rows[0],
      otherRide: otherUpdate.rows[0],
    };
  } catch (err: any) {
    try {
      await client.query('ROLLBACK');
    } catch {
      /* ignore rollback error */
    }
    return {
      success: false,
      code: 'DB_ERROR',
      message: err?.message || 'Database error during merge',
    };
  } finally {
    client.release();
  }
}
