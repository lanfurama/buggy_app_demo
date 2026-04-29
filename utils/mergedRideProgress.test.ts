import { describe, it, expect } from 'vitest';
import { buildSegmentActions, isMergedGuestDroppedOff, getMergedGuestDropLocation } from './mergedRideProgress';
import type { RouteSegment } from '../types';
import { BuggyStatus } from '../types';

const guest101 = { name: 'Guest A', roomNumber: '101', count: 2 };
const guest205 = { name: 'Guest B', roomNumber: '205', count: 1 };

describe('buildSegmentActions', () => {
  it('same-route: 1 segment → PICKUP per guest + DROPOFF', () => {
    const segments: RouteSegment[] = [
      { from: 'Lobby', to: 'Beach', onBoard: [guest101, guest205] },
    ];
    const actions = buildSegmentActions(segments);
    expect(actions).toHaveLength(3);
    expect(actions[0]).toMatchObject({ type: 'PICKUP', location: 'Lobby' });
    expect(actions[0].guests).toEqual([guest101]);
    expect(actions[1]).toMatchObject({ type: 'PICKUP', location: 'Lobby' });
    expect(actions[1].guests).toEqual([guest205]);
    expect(actions[2]).toMatchObject({ type: 'DROPOFF', location: 'Beach' });
    expect(actions[2].guests).toHaveLength(2);
  });

  it('shared pickup, different destinations: PICKUP(each) → DROPOFF(first) → DROPOFF(second)', () => {
    const segments: RouteSegment[] = [
      { from: 'Lobby', to: 'Spa', onBoard: [guest101, guest205] },
      { from: 'Spa', to: 'Beach', onBoard: [guest101] },
    ];
    const actions = buildSegmentActions(segments);
    expect(actions).toHaveLength(4);
    expect(actions[0]).toMatchObject({ type: 'PICKUP', location: 'Lobby' });
    expect(actions[0].guests).toEqual([guest101]);
    expect(actions[1]).toMatchObject({ type: 'PICKUP', location: 'Lobby' });
    expect(actions[1].guests).toEqual([guest205]);
    expect(actions[2]).toMatchObject({ type: 'DROPOFF', location: 'Spa' });
    expect(actions[2].guests).toEqual([guest205]);
    expect(actions[3]).toMatchObject({ type: 'DROPOFF', location: 'Beach' });
    expect(actions[3].guests).toEqual([guest101]);
  });

  it('different pickups, same destination: PICKUP(first) → PICKUP(second) → DROPOFF(both)', () => {
    const segments: RouteSegment[] = [
      { from: 'Lobby', to: 'Pool', onBoard: [guest101] },
      { from: 'Pool', to: 'Beach', onBoard: [guest101, guest205] },
    ];
    const actions = buildSegmentActions(segments);
    expect(actions).toHaveLength(3);
    expect(actions[0]).toMatchObject({ type: 'PICKUP', location: 'Lobby' });
    expect(actions[0].guests).toEqual([guest101]);
    expect(actions[1]).toMatchObject({ type: 'PICKUP', location: 'Pool' });
    expect(actions[1].guests).toEqual([guest205]);
    expect(actions[2]).toMatchObject({ type: 'DROPOFF', location: 'Beach' });
    expect(actions[2].guests).toHaveLength(2);
  });

  it('chain trip: PICKUP(A) → DROPOFF(A) + PICKUP(B) → DROPOFF(B) — 4 actions', () => {
    const segments: RouteSegment[] = [
      { from: 'Lobby', to: 'Pool', onBoard: [guest101] },
      { from: 'Pool', to: 'Beach', onBoard: [guest205] },
    ];
    const actions = buildSegmentActions(segments);
    expect(actions).toHaveLength(4);
    expect(actions[0]).toMatchObject({ type: 'PICKUP', location: 'Lobby' });
    expect(actions[1]).toMatchObject({ type: 'DROPOFF', location: 'Pool' });
    expect(actions[2]).toMatchObject({ type: 'PICKUP', location: 'Pool' });
    expect(actions[3]).toMatchObject({ type: 'DROPOFF', location: 'Beach' });
  });
});

describe('isMergedGuestDroppedOff', () => {
  const segments: RouteSegment[] = [
    { from: 'Lobby', to: 'Spa', onBoard: [guest101, guest205] },
    { from: 'Spa', to: 'Beach', onBoard: [guest101] },
  ];

  it('returns false when ride is not yet completed', () => {
    expect(isMergedGuestDroppedOff({ isMerged: true, status: BuggyStatus.ARRIVING, segments, mergedProgress: 0 }, '205')).toBe(false);
    expect(isMergedGuestDroppedOff({ isMerged: true, status: BuggyStatus.ON_TRIP, segments, mergedProgress: 0 }, '205')).toBe(false);
  });

  it('returns true when ride status is COMPLETED', () => {
    expect(isMergedGuestDroppedOff({ isMerged: true, status: BuggyStatus.COMPLETED, segments, mergedProgress: 0 }, '205')).toBe(true);
  });

  it('returns false for non-merged rides', () => {
    expect(isMergedGuestDroppedOff({ isMerged: false, status: BuggyStatus.COMPLETED, segments, mergedProgress: 4 }, '205')).toBe(false);
  });
});

describe('getMergedGuestDropLocation', () => {
  const segments: RouteSegment[] = [
    { from: 'Lobby', to: 'Spa', onBoard: [guest101, guest205] },
    { from: 'Spa', to: 'Beach', onBoard: [guest101] },
  ];

  it('returns correct drop location for each guest', () => {
    expect(getMergedGuestDropLocation({ isMerged: true, segments }, '205')).toBe('Spa');
    expect(getMergedGuestDropLocation({ isMerged: true, segments }, '101')).toBe('Beach');
  });

  it('returns null for unknown room', () => {
    expect(getMergedGuestDropLocation({ isMerged: true, segments }, '999')).toBeNull();
  });
});
