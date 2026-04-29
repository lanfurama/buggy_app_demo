import { describe, it, expect } from 'vitest';
import { canCombineRides, calculateOptimalMergeRoute } from './mergeRideService';
import { BuggyStatus, RideRequest } from '../types';

const makeRide = (overrides: Partial<RideRequest> = {}): RideRequest => ({
  id: '1',
  guestName: 'Guest',
  roomNumber: '101',
  pickup: 'Lobby',
  destination: 'Beach',
  status: BuggyStatus.SEARCHING,
  timestamp: Date.now(),
  guestCount: 2,
  ...overrides,
});

describe('canCombineRides', () => {
  it('returns true when both SEARCHING and total guests <= capacity', () => {
    const r1 = makeRide({ id: '1', guestCount: 2 });
    const r2 = makeRide({ id: '2', guestCount: 3 });
    expect(canCombineRides(r1, r2, 7)).toBe(true);
  });

  it('returns true when total guests equals max capacity exactly', () => {
    const r1 = makeRide({ id: '1', guestCount: 4 });
    const r2 = makeRide({ id: '2', guestCount: 3 });
    expect(canCombineRides(r1, r2, 7)).toBe(true);
  });

  it('returns false when total guests exceeds capacity', () => {
    const r1 = makeRide({ id: '1', guestCount: 4 });
    const r2 = makeRide({ id: '2', guestCount: 4 });
    expect(canCombineRides(r1, r2, 7)).toBe(false);
  });

  it('returns false when ride1 is not SEARCHING', () => {
    const r1 = makeRide({ id: '1', status: BuggyStatus.ARRIVING });
    const r2 = makeRide({ id: '2' });
    expect(canCombineRides(r1, r2, 7)).toBe(false);
  });

  it('returns false when ride2 is not SEARCHING', () => {
    const r1 = makeRide({ id: '1' });
    const r2 = makeRide({ id: '2', status: BuggyStatus.ON_TRIP });
    expect(canCombineRides(r1, r2, 7)).toBe(false);
  });

  it('returns true when ride1 destination is TBD', () => {
    const r1 = makeRide({ id: '1', destination: 'TBD' });
    const r2 = makeRide({ id: '2' });
    expect(canCombineRides(r1, r2, 7)).toBe(true);
  });

  it('returns true when ride2 destination is TBD', () => {
    const r1 = makeRide({ id: '1' });
    const r2 = makeRide({ id: '2', destination: 'TBD' });
    expect(canCombineRides(r1, r2, 7)).toBe(true);
  });

  it('returns true when both destinations are TBD', () => {
    const r1 = makeRide({ id: '1', destination: 'TBD' });
    const r2 = makeRide({ id: '2', destination: 'TBD' });
    expect(canCombineRides(r1, r2, 7)).toBe(true);
  });

  it('returns false when ride1 pickup equals destination', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'Lobby' });
    const r2 = makeRide({ id: '2' });
    expect(canCombineRides(r1, r2, 7)).toBe(false);
  });

  it('returns false when ride2 pickup equals destination', () => {
    const r1 = makeRide({ id: '1' });
    const r2 = makeRide({ id: '2', pickup: 'Beach', destination: 'Beach' });
    expect(canCombineRides(r1, r2, 7)).toBe(false);
  });

  it('defaults guestCount to 1 when undefined', () => {
    const r1 = makeRide({ id: '1', guestCount: undefined });
    const r2 = makeRide({ id: '2', guestCount: undefined });
    expect(canCombineRides(r1, r2, 2)).toBe(true);
    expect(canCombineRides(r1, r2, 1)).toBe(false);
  });
});

describe('calculateOptimalMergeRoute', () => {
  const coordMap: Record<string, { lat: number; lng: number }> = {
    Lobby: { lat: 16.1, lng: 108.1 },
    Beach: { lat: 16.2, lng: 108.2 },
    Pool: { lat: 16.15, lng: 108.15 },
    Spa: { lat: 16.12, lng: 108.12 },
  };

  const resolveCoord = (name: string) => coordMap[name] || null;
  const calcDist = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
    Math.sqrt((a.lat - b.lat) ** 2 + (a.lng - b.lng) ** 2);

  it('same route: single segment with both guests onBoard', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'Beach', roomNumber: '101' });
    const r2 = makeRide({ id: '2', pickup: 'Lobby', destination: 'Beach', roomNumber: '205' });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0].onBoard).toHaveLength(2);
    expect(result.pickup).toBe('Lobby');
    expect(result.destination).toBe('Beach');
    expect(result.isChainTrip).toBe(false);
  });

  it('chain trip: ride1.dest === ride2.pickup', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'Pool', roomNumber: '101' });
    const r2 = makeRide({ id: '2', pickup: 'Pool', destination: 'Beach', roomNumber: '205' });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);
    expect(result.isChainTrip).toBe(true);
    expect(result.routePath.length).toBeGreaterThanOrEqual(3);
  });

  it('missing coordinates: falls back to time-ordered chain', () => {
    const r1 = makeRide({ id: '1', pickup: 'Unknown1', destination: 'Unknown2', timestamp: 100 });
    const r2 = makeRide({ id: '2', pickup: 'Unknown3', destination: 'Unknown4', timestamp: 200 });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);
    expect(result.segments).toHaveLength(2);
    expect(result.pickup).toBe('Unknown1');
    expect(result.destination).toBe('Unknown4');
  });

  it('shared pickup different destinations: pickup appears once in routePath', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'Beach', roomNumber: '101' });
    const r2 = makeRide({ id: '2', pickup: 'Lobby', destination: 'Spa', roomNumber: '205' });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);
    expect(result.routePath[0]).toBe('Lobby');
    expect(result.segments[0].onBoard).toHaveLength(2);
  });

  it('allPoints deduplicates to 3 when rides share one location', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'Beach', roomNumber: '101' });
    const r2 = makeRide({ id: '2', pickup: 'Lobby', destination: 'Spa', roomNumber: '205' });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);
    expect(result.routePath.length).toBe(3);
    expect(result.segments.length).toBeGreaterThanOrEqual(2);
  });
});

describe('calculateOptimalMergeRoute with TBD destination', () => {
  const coordMap: Record<string, { lat: number; lng: number }> = {
    Lobby: { lat: 16.1, lng: 108.1 },
    Beach: { lat: 16.2, lng: 108.2 },
    Pool: { lat: 16.15, lng: 108.15 },
  };

  const resolveCoord = (name: string) => coordMap[name] || null;
  const calcDist = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
    Math.sqrt((a.lat - b.lat) ** 2 + (a.lng - b.lng) ** 2);

  it('one ride TBD: uses the other ride destination', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'TBD', timestamp: 100 });
    const r2 = makeRide({ id: '2', pickup: 'Pool', destination: 'Beach', timestamp: 200 });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);
    expect(result.destination).toBe('Beach');
    expect(result.segments.length).toBeGreaterThanOrEqual(1);
  });

  it('both rides TBD: destination is TBD', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'TBD', timestamp: 100 });
    const r2 = makeRide({ id: '2', pickup: 'Pool', destination: 'TBD', timestamp: 200 });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);
    expect(result.destination).toBe('TBD');
  });

  it('same pickup both TBD: single pickup point', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'TBD', timestamp: 100 });
    const r2 = makeRide({ id: '2', pickup: 'Lobby', destination: 'TBD', timestamp: 200 });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);
    expect(result.pickup).toBe('Lobby');
    expect(result.destination).toBe('TBD');
    expect(result.segments).toHaveLength(1);
    expect(result.segments[0].onBoard).toHaveLength(2);
  });

  it('TBD ride with driver position: picks nearest pickup first', () => {
    const driverPos = { lat: 16.15, lng: 108.15 }; // At Pool
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'TBD', timestamp: 100 });
    const r2 = makeRide({ id: '2', pickup: 'Pool', destination: 'TBD', timestamp: 200 });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist, driverPos);
    expect(result.pickup).toBe('Pool');
  });
});

describe('calculateOptimalMergeRoute with driverPosition', () => {
  const coordMap: Record<string, { lat: number; lng: number }> = {
    Lobby: { lat: 16.1, lng: 108.1 },
    Beach: { lat: 16.2, lng: 108.2 },
    Pool: { lat: 16.15, lng: 108.15 },
    Spa: { lat: 16.12, lng: 108.12 },
  };

  const resolveCoord = (name: string) => coordMap[name] || null;
  const calcDist = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) =>
    Math.sqrt((a.lat - b.lat) ** 2 + (a.lng - b.lng) ** 2);

  it('driver near Lobby: route starts with Lobby pickup', () => {
    const driverPos = { lat: 16.1, lng: 108.1 }; // At Lobby
    const r1 = makeRide({ id: '1', pickup: 'Pool', destination: 'Beach', roomNumber: '101' });
    const r2 = makeRide({ id: '2', pickup: 'Lobby', destination: 'Spa', roomNumber: '205' });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist, driverPos);

    expect(result.routePath[0]).toBe('Lobby');
  });

  it('driver near Pool: route starts with Pool pickup', () => {
    const driverPos = { lat: 16.15, lng: 108.15 }; // At Pool
    const r1 = makeRide({ id: '1', pickup: 'Pool', destination: 'Beach', roomNumber: '101' });
    const r2 = makeRide({ id: '2', pickup: 'Lobby', destination: 'Spa', roomNumber: '205' });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist, driverPos);

    expect(result.routePath[0]).toBe('Pool');
  });

  it('driverPosition null: behaves same as without param', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'Beach', roomNumber: '101' });
    const r2 = makeRide({ id: '2', pickup: 'Pool', destination: 'Spa', roomNumber: '205' });
    const resultWithNull = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist, null);
    const resultWithout = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);

    expect(resultWithNull.routePath).toEqual(resultWithout.routePath);
    expect(resultWithNull.segments.length).toEqual(resultWithout.segments.length);
  });
});
