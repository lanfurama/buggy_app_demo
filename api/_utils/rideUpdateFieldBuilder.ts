// Builds the dynamic SET clause and values array for ride_requests UPDATE queries
import type { RideRequest } from '../_models/rideRequestModel.js';

type UpdateInput = Partial<Omit<RideRequest, 'id' | 'created_at' | 'updated_at'>>;

// Valid status transitions (state machine)
const VALID_TRANSITIONS: Record<string, string[]> = {
  IDLE: ['SEARCHING', 'CANCELLED'],
  SEARCHING: ['ASSIGNED', 'CANCELLED'],
  ASSIGNED: ['ARRIVING', 'ON_TRIP', 'CANCELLED'],
  // ARRIVING → COMPLETED is needed for merged rides: during a merged trip,
  // status stays at ARRIVING the whole time (granular progress lives in
  // merged_progress/segments), so completion must skip ON_TRIP.
  ARRIVING: ['ON_TRIP', 'COMPLETED', 'CANCELLED'],
  ON_TRIP: ['COMPLETED', 'CANCELLED'],
  // Terminal states - no further transitions
  COMPLETED: [],
  CANCELLED: [],
};

export function validateStatusTransition(oldStatus: string, newStatus: string): boolean {
  const allowed = VALID_TRANSITIONS[oldStatus];
  if (!allowed) return false;
  return allowed.includes(newStatus);
}

export function buildRideUpdateFields(
  rideRequest: UpdateInput,
  currentRide: RideRequest
): { fields: string[]; values: any[]; paramCount: number } {
  const fields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (rideRequest.guest_name !== undefined) { fields.push(`guest_name = $${paramCount++}`); values.push(rideRequest.guest_name); }
  if (rideRequest.room_number !== undefined) { fields.push(`room_number = $${paramCount++}`); values.push(rideRequest.room_number); }
  if (rideRequest.pickup !== undefined) { fields.push(`pickup = $${paramCount++}`); values.push(rideRequest.pickup); }
  if (rideRequest.destination !== undefined) { fields.push(`destination = $${paramCount++}`); values.push(rideRequest.destination); }

  if (rideRequest.status !== undefined) {
    const newStatus = rideRequest.status;
    const oldStatus = currentRide.status;

    // Enforce valid status transitions
    if (oldStatus !== newStatus && !validateStatusTransition(oldStatus, newStatus)) {
      throw new Error(`Invalid status transition from ${oldStatus} to ${newStatus}`);
    }

    fields.push(`status = $${paramCount++}`);
    values.push(newStatus);
    if (newStatus === 'ASSIGNED' && oldStatus !== 'ASSIGNED') {
      fields.push(`assigned_timestamp = CURRENT_TIMESTAMP`);
    }
    if (newStatus === 'ON_TRIP' && oldStatus !== 'ON_TRIP') {
      fields.push(`pick_timestamp = CURRENT_TIMESTAMP`);
    }
    if (newStatus === 'COMPLETED' && oldStatus !== 'COMPLETED') {
      fields.push(`drop_timestamp = CURRENT_TIMESTAMP`);
    }
  }

  if (rideRequest.timestamp !== undefined) { fields.push(`timestamp = $${paramCount++}`); values.push(rideRequest.timestamp); }
  if (rideRequest.driver_id !== undefined) { fields.push(`driver_id = $${paramCount++}`); values.push(rideRequest.driver_id); }
  if (rideRequest.eta !== undefined) { fields.push(`eta = $${paramCount++}`); values.push(rideRequest.eta); }
  if (rideRequest.rating !== undefined) { fields.push(`rating = $${paramCount++}`); values.push(rideRequest.rating ?? null); }
  if (rideRequest.feedback !== undefined) { fields.push(`feedback = $${paramCount++}`); values.push(rideRequest.feedback ?? null); }
  if (rideRequest.guest_count !== undefined) { fields.push(`guest_count = $${paramCount++}`); values.push(rideRequest.guest_count); }
  if (rideRequest.notes !== undefined) { fields.push(`notes = $${paramCount++}`); values.push(rideRequest.notes || null); }

  const r = rideRequest as any;
  if (r.is_merged !== undefined) { fields.push(`is_merged = $${paramCount++}`); values.push(r.is_merged); }
  if (r.segments !== undefined) {
    fields.push(`segments = $${paramCount++}`);
    values.push(typeof r.segments === 'string' ? r.segments : JSON.stringify(r.segments));
  }
  if (r.merged_progress !== undefined) { fields.push(`merged_progress = $${paramCount++}`); values.push(r.merged_progress); }
  if (r.merged_into_id !== undefined) { fields.push(`merged_into_id = $${paramCount++}`); values.push(r.merged_into_id); }

  return { fields, values, paramCount };
}
