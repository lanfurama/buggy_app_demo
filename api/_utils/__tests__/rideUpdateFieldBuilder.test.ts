/**
 * Unit tests for rideUpdateFieldBuilder.ts
 *
 * Covers:
 * - validateStatusTransition: all valid paths and invalid paths
 * - buildRideUpdateFields: field mapping, timestamp injection, and transition enforcement
 */

import { describe, it, expect } from 'vitest';
import { validateStatusTransition, buildRideUpdateFields } from '../rideUpdateFieldBuilder.js';
import type { RideRequest } from '../../_models/rideRequestModel.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeRide(overrides: Partial<RideRequest> = {}): RideRequest {
  return {
    id: 1,
    guest_name: 'Test Guest',
    room_number: '101',
    pickup: 'Lobby',
    destination: 'Beach',
    status: 'SEARCHING',
    timestamp: new Date().toISOString(),
    driver_id: null,
    eta: null,
    rating: null,
    feedback: null,
    guest_count: 1,
    notes: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    ...overrides,
  } as unknown as RideRequest;
}

// ---------------------------------------------------------------------------
// validateStatusTransition — happy paths (transitions that MUST return true)
// ---------------------------------------------------------------------------

describe('validateStatusTransition — valid transitions', () => {
  it('should return true for IDLE → SEARCHING', () => {
    expect(validateStatusTransition('IDLE', 'SEARCHING')).toBe(true);
  });

  it('should return true for IDLE → CANCELLED', () => {
    expect(validateStatusTransition('IDLE', 'CANCELLED')).toBe(true);
  });

  it('should return true for SEARCHING → ASSIGNED', () => {
    expect(validateStatusTransition('SEARCHING', 'ASSIGNED')).toBe(true);
  });

  it('should return true for SEARCHING → CANCELLED', () => {
    expect(validateStatusTransition('SEARCHING', 'CANCELLED')).toBe(true);
  });

  it('should return true for ASSIGNED → ARRIVING', () => {
    expect(validateStatusTransition('ASSIGNED', 'ARRIVING')).toBe(true);
  });

  it('should return true for ASSIGNED → CANCELLED', () => {
    expect(validateStatusTransition('ASSIGNED', 'CANCELLED')).toBe(true);
  });

  it('should return true for ARRIVING → ON_TRIP', () => {
    expect(validateStatusTransition('ARRIVING', 'ON_TRIP')).toBe(true);
  });

  it('should return true for ARRIVING → COMPLETED (merged ride skip)', () => {
    expect(validateStatusTransition('ARRIVING', 'COMPLETED')).toBe(true);
  });

  it('should return true for ARRIVING → CANCELLED', () => {
    expect(validateStatusTransition('ARRIVING', 'CANCELLED')).toBe(true);
  });

  it('should return true for ON_TRIP → COMPLETED', () => {
    expect(validateStatusTransition('ON_TRIP', 'COMPLETED')).toBe(true);
  });

  it('should return true for ON_TRIP → CANCELLED', () => {
    expect(validateStatusTransition('ON_TRIP', 'CANCELLED')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// validateStatusTransition — THE BUG: ASSIGNED → ON_TRIP
// ---------------------------------------------------------------------------

describe('validateStatusTransition — ASSIGNED → ON_TRIP (previously blocked)', () => {
  it('should return true for ASSIGNED → ON_TRIP (pickup button)', () => {
    expect(validateStatusTransition('ASSIGNED', 'ON_TRIP')).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// validateStatusTransition — invalid transitions (must return false)
// ---------------------------------------------------------------------------

describe('validateStatusTransition — invalid transitions', () => {
  it('should return false for COMPLETED → ON_TRIP', () => {
    expect(validateStatusTransition('COMPLETED', 'ON_TRIP')).toBe(false);
  });

  it('should return false for COMPLETED → ARRIVING', () => {
    expect(validateStatusTransition('COMPLETED', 'ARRIVING')).toBe(false);
  });

  it('should return false for COMPLETED → SEARCHING', () => {
    expect(validateStatusTransition('COMPLETED', 'SEARCHING')).toBe(false);
  });

  it('should return false for CANCELLED → ON_TRIP', () => {
    expect(validateStatusTransition('CANCELLED', 'ON_TRIP')).toBe(false);
  });

  it('should return false for CANCELLED → ASSIGNED', () => {
    expect(validateStatusTransition('CANCELLED', 'ASSIGNED')).toBe(false);
  });

  it('should return false for ON_TRIP → ASSIGNED', () => {
    expect(validateStatusTransition('ON_TRIP', 'ASSIGNED')).toBe(false);
  });

  it('should return false for ARRIVING → SEARCHING (backwards)', () => {
    expect(validateStatusTransition('ARRIVING', 'SEARCHING')).toBe(false);
  });

  it('should return false for an unknown oldStatus', () => {
    expect(validateStatusTransition('UNKNOWN_STATE', 'ON_TRIP')).toBe(false);
  });

  it('should return false for an unknown newStatus', () => {
    expect(validateStatusTransition('ASSIGNED', 'NONEXISTENT')).toBe(false);
  });

  it('should return false for empty string oldStatus', () => {
    expect(validateStatusTransition('', 'ON_TRIP')).toBe(false);
  });

  it('should return false for empty string newStatus', () => {
    expect(validateStatusTransition('ASSIGNED', '')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// buildRideUpdateFields — field mapping
// ---------------------------------------------------------------------------

describe('buildRideUpdateFields — field mapping', () => {
  it('should include no fields when update input is empty', () => {
    const ride = makeRide({ status: 'SEARCHING' });
    const { fields, values } = buildRideUpdateFields({}, ride);
    expect(fields).toHaveLength(0);
    expect(values).toHaveLength(0);
  });

  it('should map guest_name into SET clause', () => {
    const ride = makeRide();
    const { fields, values } = buildRideUpdateFields({ guest_name: 'Alice' }, ride);
    expect(fields[0]).toBe('guest_name = $1');
    expect(values[0]).toBe('Alice');
  });

  it('should map room_number into SET clause', () => {
    const ride = makeRide();
    const { fields, values } = buildRideUpdateFields({ room_number: '202' }, ride);
    expect(fields[0]).toBe('room_number = $1');
    expect(values[0]).toBe('202');
  });

  it('should map multiple scalar fields with incrementing param indices', () => {
    const ride = makeRide();
    const { fields, values, paramCount } = buildRideUpdateFields(
      { guest_name: 'Bob', room_number: '303', pickup: 'Reception', destination: 'Spa' },
      ride,
    );
    expect(fields).toHaveLength(4);
    expect(fields[0]).toBe('guest_name = $1');
    expect(fields[1]).toBe('room_number = $2');
    expect(fields[2]).toBe('pickup = $3');
    expect(fields[3]).toBe('destination = $4');
    expect(values).toEqual(['Bob', '303', 'Reception', 'Spa']);
    expect(paramCount).toBe(5);
  });

  it('should store null for rating when value is null', () => {
    const ride = makeRide();
    const { values } = buildRideUpdateFields({ rating: null } as any, ride);
    expect(values[0]).toBeNull();
  });

  it('should store null for notes when value is empty string', () => {
    const ride = makeRide();
    const { values } = buildRideUpdateFields({ notes: '' }, ride);
    expect(values[0]).toBeNull();
  });

  it('should store null for feedback when value is null', () => {
    const ride = makeRide();
    const { values } = buildRideUpdateFields({ feedback: null } as any, ride);
    expect(values[0]).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// buildRideUpdateFields — status transitions and timestamp injection
// ---------------------------------------------------------------------------

describe('buildRideUpdateFields — status transitions', () => {
  it('should add assigned_timestamp when transitioning to ASSIGNED', () => {
    const ride = makeRide({ status: 'SEARCHING' });
    const { fields } = buildRideUpdateFields({ status: 'ASSIGNED' }, ride);
    expect(fields).toContain('status = $1');
    expect(fields).toContain('assigned_timestamp = CURRENT_TIMESTAMP');
  });

  it('should not add assigned_timestamp when status is already ASSIGNED', () => {
    const ride = makeRide({ status: 'ASSIGNED' });
    // same→same: no transition guard fires, no timestamp side-effect
    const { fields } = buildRideUpdateFields({ status: 'ASSIGNED' }, ride);
    expect(fields).not.toContain('assigned_timestamp = CURRENT_TIMESTAMP');
  });

  it('should add pick_timestamp when transitioning to ON_TRIP from ARRIVING', () => {
    const ride = makeRide({ status: 'ARRIVING' });
    const { fields } = buildRideUpdateFields({ status: 'ON_TRIP' }, ride);
    expect(fields).toContain('status = $1');
    expect(fields).toContain('pick_timestamp = CURRENT_TIMESTAMP');
  });

  it('should add drop_timestamp when transitioning to COMPLETED from ON_TRIP', () => {
    const ride = makeRide({ status: 'ON_TRIP' });
    const { fields } = buildRideUpdateFields({ status: 'COMPLETED' }, ride);
    expect(fields).toContain('status = $1');
    expect(fields).toContain('drop_timestamp = CURRENT_TIMESTAMP');
  });

  it('should add drop_timestamp when transitioning to COMPLETED from ARRIVING (merged skip)', () => {
    const ride = makeRide({ status: 'ARRIVING' });
    const { fields } = buildRideUpdateFields({ status: 'COMPLETED' }, ride);
    expect(fields).toContain('status = $1');
    expect(fields).toContain('drop_timestamp = CURRENT_TIMESTAMP');
  });

  it('should not add pick_timestamp when status is already ON_TRIP', () => {
    const ride = makeRide({ status: 'ON_TRIP' });
    const { fields } = buildRideUpdateFields({ status: 'ON_TRIP' }, ride);
    expect(fields).not.toContain('pick_timestamp = CURRENT_TIMESTAMP');
  });
});

// ---------------------------------------------------------------------------
// buildRideUpdateFields — invalid transition throws
// ---------------------------------------------------------------------------

describe('buildRideUpdateFields — invalid transition throws', () => {
  it('should throw when transitioning COMPLETED → ON_TRIP', () => {
    const ride = makeRide({ status: 'COMPLETED' });
    expect(() => buildRideUpdateFields({ status: 'ON_TRIP' }, ride)).toThrowError(
      'Invalid status transition from COMPLETED to ON_TRIP',
    );
  });

  it('should throw when transitioning CANCELLED → ASSIGNED', () => {
    const ride = makeRide({ status: 'CANCELLED' });
    expect(() => buildRideUpdateFields({ status: 'ASSIGNED' }, ride)).toThrowError(
      'Invalid status transition from CANCELLED to ASSIGNED',
    );
  });

  it('should allow transitioning ASSIGNED → ON_TRIP (pickup button)', () => {
    const ride = makeRide({ status: 'ASSIGNED' });
    const { fields, values } = buildRideUpdateFields({ status: 'ON_TRIP' }, ride);
    expect(fields.some(f => f.startsWith('status'))).toBe(true);
    expect(values).toContain('ON_TRIP');
  });
});

// ---------------------------------------------------------------------------
// buildRideUpdateFields — merged ride fields
// ---------------------------------------------------------------------------

describe('buildRideUpdateFields — merged ride fields', () => {
  it('should include is_merged field when provided', () => {
    const ride = makeRide();
    const { fields, values } = buildRideUpdateFields({ is_merged: true } as any, ride);
    expect(fields[0]).toBe('is_merged = $1');
    expect(values[0]).toBe(true);
  });

  it('should include merged_into_id field when provided', () => {
    const ride = makeRide();
    const { fields, values } = buildRideUpdateFields({ merged_into_id: 42 } as any, ride);
    expect(fields[0]).toBe('merged_into_id = $1');
    expect(values[0]).toBe(42);
  });

  it('should include merged_progress field when provided', () => {
    const ride = makeRide();
    const { fields, values } = buildRideUpdateFields({ merged_progress: 1 } as any, ride);
    expect(fields[0]).toBe('merged_progress = $1');
    expect(values[0]).toBe(1);
  });

  it('should JSON-stringify segments object before storing', () => {
    const ride = makeRide();
    const segments = [{ from: 'Lobby', to: 'Beach', onBoard: [] }];
    const { fields, values } = buildRideUpdateFields({ segments } as any, ride);
    expect(fields[0]).toBe('segments = $1');
    expect(values[0]).toBe(JSON.stringify(segments));
  });

  it('should pass through segments string unchanged', () => {
    const ride = makeRide();
    const segStr = '[{"from":"Lobby","to":"Beach","onBoard":[]}]';
    const { fields, values } = buildRideUpdateFields({ segments: segStr } as any, ride);
    expect(values[0]).toBe(segStr);
  });
});
