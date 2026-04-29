# Driver Merge Trip — Bug Fixes & UX Improvements — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix critical logic bugs in driver merge trip feature and improve guest UX (merged route visibility, per-guest chat) — all backward-compatible for production.

**Architecture:** Pure client-side logic fixes (no DB schema changes). One route-level middleware addition. Guest UI already has `MergedTripDetails.tsx` which also needs the same alternating-assumption fix. Chat enhancement uses existing `ServiceChat` component with room-number routing.

**Tech Stack:** React 19, TypeScript, Vitest, Express 4, PostgreSQL (no schema changes)

---

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `services/mergeRideService.ts` | Modify | Add TBD/degenerate guards to `canCombineRides`, add `allPoints < 4` guard |
| `utils/mergedRideProgress.ts` | Read only | Reference — `buildSegmentActions` is correct, no changes needed |
| `components/driver/hooks/useRideActions.ts` | Modify | Fix `advanceMergedProgress` signature + add optimistic update |
| `components/driver/CurrentJobCardMerged.tsx` | Modify | Pass `actionType` to `onAdvanceStep`, fix segment done/current logic |
| `components/DriverPortal.tsx` | Modify | Update `onAdvanceStep` signature, enable chat for merged rides |
| `components/guest/BuggyRequest/components/MergedTripDetails.tsx` | Modify | Fix alternating-assumption progress calc, use `buildSegmentActions` |
| `api/_routes/rideLockRoutes.ts` | Modify | Add `requireStaff` middleware to merge-accept route |
| `services/dataService.ts` | Modify | Remove production console.log leaks |
| `types.ts` | Modify | Fix misleading comment on `mergedProgress` |
| `services/mergeRideService.test.ts` | Create | Unit tests for `canCombineRides` and `calculateOptimalMergeRoute` |
| `utils/mergedRideProgress.test.ts` | Create | Unit tests for `buildSegmentActions` |

---

## Task 1: Unit tests for `canCombineRides` and `calculateOptimalMergeRoute`

**Files:**
- Create: `services/mergeRideService.test.ts`
- Read: `services/mergeRideService.ts`

- [ ] **Step 1: Write failing tests for `canCombineRides`**

```typescript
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

  it('returns false when ride1 destination is TBD', () => {
    const r1 = makeRide({ id: '1', destination: 'TBD' });
    const r2 = makeRide({ id: '2' });
    expect(canCombineRides(r1, r2, 7)).toBe(false);
  });

  it('returns false when ride2 destination is TBD', () => {
    const r1 = makeRide({ id: '1' });
    const r2 = makeRide({ id: '2', destination: 'TBD' });
    expect(canCombineRides(r1, r2, 7)).toBe(false);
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
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run services/mergeRideService.test.ts`
Expected: Tests for TBD and pickup===destination FAIL (guards not yet implemented).

- [ ] **Step 3: Add TBD and degenerate guards to `canCombineRides`**

In `services/mergeRideService.ts`, replace the `canCombineRides` function:

```typescript
export const canCombineRides = (
  ride1: RideRequest,
  ride2: RideRequest,
  maxCapacity: number
): boolean => {
  // Don't merge rides with unknown destination
  if (ride1.destination === 'TBD' || ride2.destination === 'TBD') return false;
  // Don't merge degenerate rides (pickup === destination)
  if (ride1.pickup === ride1.destination || ride2.pickup === ride2.destination) return false;

  const totalGuests = (ride1.guestCount || 1) + (ride2.guestCount || 1);
  return (
    totalGuests <= maxCapacity &&
    ride1.status === BuggyStatus.SEARCHING &&
    ride2.status === BuggyStatus.SEARCHING
  );
};
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run services/mergeRideService.test.ts`
Expected: All `canCombineRides` tests PASS.

- [ ] **Step 5: Write tests for `calculateOptimalMergeRoute` edge cases**

Append to `services/mergeRideService.test.ts`:

```typescript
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
    // Both guests should board at Lobby
    expect(result.segments[0].onBoard).toHaveLength(2);
  });

  it('allPoints deduplicates to 3 when rides share one location', () => {
    // ride1: Lobby→Beach, ride2: Lobby→Spa — 3 unique points
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'Beach', roomNumber: '101' });
    const r2 = makeRide({ id: '2', pickup: 'Lobby', destination: 'Spa', roomNumber: '205' });
    const result = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);

    // Should still produce a valid route
    expect(result.routePath.length).toBe(3);
    expect(result.segments.length).toBeGreaterThanOrEqual(2);
  });
});
```

- [ ] **Step 6: Run tests to verify they pass**

Run: `npx vitest run services/mergeRideService.test.ts`
Expected: All tests PASS. (The 3-point case works because permutation still handles N=3 correctly with pickup-before-dest constraint.)

- [ ] **Step 7: Commit**

```bash
git add services/mergeRideService.test.ts services/mergeRideService.ts
git commit -m "fix: add TBD and degenerate ride guards to canCombineRides

Rides with destination='TBD' or pickup===destination were passing
merge eligibility check, causing invalid route calculations.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Unit tests for `buildSegmentActions` and fix guest-side progress bug

**Files:**
- Create: `utils/mergedRideProgress.test.ts`
- Read: `utils/mergedRideProgress.ts`
- Modify: `components/guest/BuggyRequest/components/MergedTripDetails.tsx`

- [ ] **Step 1: Write tests for `buildSegmentActions`**

```typescript
import { describe, it, expect } from 'vitest';
import { buildSegmentActions, isMergedGuestDroppedOff, getMergedGuestDropLocation } from './mergedRideProgress';
import type { RouteSegment } from '../types';

const guest101 = { name: 'Guest A', roomNumber: '101', count: 2 };
const guest205 = { name: 'Guest B', roomNumber: '205', count: 1 };

describe('buildSegmentActions', () => {
  it('same-route: 1 segment → PICKUP + DROPOFF', () => {
    const segments: RouteSegment[] = [
      { from: 'Lobby', to: 'Beach', onBoard: [guest101, guest205] },
    ];
    const actions = buildSegmentActions(segments);

    expect(actions).toHaveLength(2);
    expect(actions[0]).toMatchObject({ type: 'PICKUP', location: 'Lobby' });
    expect(actions[0].guests).toHaveLength(2);
    expect(actions[1]).toMatchObject({ type: 'DROPOFF', location: 'Beach' });
    expect(actions[1].guests).toHaveLength(2);
  });

  it('shared pickup, different destinations: PICKUP(both) → DROPOFF(first) → DROPOFF(second)', () => {
    const segments: RouteSegment[] = [
      { from: 'Lobby', to: 'Spa', onBoard: [guest101, guest205] },
      { from: 'Spa', to: 'Beach', onBoard: [guest101] },
    ];
    const actions = buildSegmentActions(segments);

    expect(actions).toHaveLength(3);
    expect(actions[0]).toMatchObject({ type: 'PICKUP', location: 'Lobby' });
    expect(actions[0].guests).toHaveLength(2);
    expect(actions[1]).toMatchObject({ type: 'DROPOFF', location: 'Spa' });
    expect(actions[1].guests).toEqual([guest205]);
    expect(actions[2]).toMatchObject({ type: 'DROPOFF', location: 'Beach' });
    expect(actions[2].guests).toEqual([guest101]);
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
  // actions: [PICKUP(both)@Lobby, DROPOFF(205)@Spa, DROPOFF(101)@Beach]

  it('returns false when progress has not passed dropoff', () => {
    expect(isMergedGuestDroppedOff({ isMerged: true, segments, mergedProgress: 0 }, '205')).toBe(false);
    expect(isMergedGuestDroppedOff({ isMerged: true, segments, mergedProgress: 1 }, '205')).toBe(false);
  });

  it('returns true when progress has passed dropoff', () => {
    // 205 dropoff is at action index 1, so progress > 1 means dropped
    expect(isMergedGuestDroppedOff({ isMerged: true, segments, mergedProgress: 2 }, '205')).toBe(true);
  });

  it('returns false for non-merged rides', () => {
    expect(isMergedGuestDroppedOff({ isMerged: false, segments, mergedProgress: 3 }, '205')).toBe(false);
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
```

- [ ] **Step 2: Run tests to verify they pass**

Run: `npx vitest run utils/mergedRideProgress.test.ts`
Expected: All PASS — `buildSegmentActions` is correct, these tests confirm the behavior we depend on.

- [ ] **Step 3: Fix `MergedTripDetails.tsx` — replace alternating-assumption progress with `buildSegmentActions`**

In `components/guest/BuggyRequest/components/MergedTripDetails.tsx`, replace the entire file:

```typescript
// Migrated from components/BuggyBooking/MergedTripDetails.tsx
import React, { useMemo } from 'react';
import { Link2 } from 'lucide-react';
import { RideRequest } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { buildSegmentActions } from '../../../../utils/mergedRideProgress';

interface MergedTripDetailsProps { activeRide: RideRequest; roomNumber?: string; accentColor: string; }

const CarIcon = ({ size, color }: { size: number; color: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
    <circle cx="7" cy="17" r="2" /><path d="M9 17h6" /><circle cx="17" cy="17" r="2" />
  </svg>
);

export const MergedTripDetails: React.FC<MergedTripDetailsProps> = ({ activeRide, roomNumber, accentColor }) => {
  const { t } = useTranslation();
  if (!activeRide.isMerged || !activeRide.segments?.length) return null;
  const myRoom = roomNumber || '';
  const progress = activeRide.mergedProgress ?? 0;

  const actions = useMemo(() => buildSegmentActions(activeRide.segments!), [activeRide.segments]);

  // Derive per-segment done/active state from the flat action list
  const segmentStates = useMemo(() => {
    const states: Array<{ isDone: boolean; isActive: boolean }> = [];
    for (let idx = 0; idx < activeRide.segments!.length; idx++) {
      const segActions = actions.filter(a => a.segmentIdx === idx);
      const allDone = segActions.length > 0 && segActions.every((_, ai) => {
        const globalIdx = actions.indexOf(segActions[ai]);
        return progress > globalIdx;
      });
      const anyActive = segActions.some((_, ai) => {
        const globalIdx = actions.indexOf(segActions[ai]);
        return progress === globalIdx;
      });
      states.push({ isDone: allDone, isActive: anyActive });
    }
    return states;
  }, [actions, progress, activeRide.segments]);

  return (
    <div className="px-2 pb-2 pt-1.5">
      <div className="flex items-center gap-1 mb-1.5">
        <Link2 className="w-3 h-3" style={{ color: accentColor }} />
        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: accentColor }}>{t('merged_trip_route')}</span>
      </div>
      <div className="space-y-1">
        {activeRide.segments!.map((seg, idx) => {
          const { isDone, isActive } = segmentStates[idx];
          const isMySegment = seg.onBoard.some((g) => g.roomNumber === myRoom);
          const textColor = isDone ? '#9ca3af' : isActive ? '#065f46' : '#374151';
          return (
            <div key={idx} className="flex items-center gap-1.5 rounded-md px-2 py-1" style={{ background: isActive ? 'rgba(16,185,129,0.07)' : isDone ? 'rgba(107,114,128,0.04)' : 'transparent', borderLeft: isMySegment || isActive ? `2px solid ${accentColor}` : '2px solid transparent' }}>
              <div className="flex-shrink-0">
                {isDone ? <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg> : isActive ? <CarIcon size={12} color={accentColor} /> : <span className="w-2.5 h-2.5 rounded-full border-[1.5px] inline-block" style={{ borderColor: 'rgba(107,114,128,0.4)' }} />}
              </div>
              <span className="text-xs font-medium min-w-0" style={{ color: textColor, wordBreak: 'break-word' }}>{seg.from}</span>
              <span className="text-gray-400 text-[10px] flex-shrink-0">→</span>
              <span className="text-xs font-bold min-w-0" style={{ color: textColor, wordBreak: 'break-word' }}>{seg.to}</span>
              {isMySegment && <span className="text-[11px] font-bold ml-auto flex-shrink-0 px-1.5 py-0.5 rounded" style={{ background: `${accentColor}15`, color: accentColor }}>{t('merged_trip_you')}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
};
```

- [ ] **Step 4: Run tests**

Run: `npx vitest run utils/mergedRideProgress.test.ts`
Expected: All PASS.

- [ ] **Step 5: Commit**

```bash
git add utils/mergedRideProgress.test.ts components/guest/BuggyRequest/components/MergedTripDetails.tsx
git commit -m "fix: replace alternating-assumption progress calc in MergedTripDetails

Guest-side MergedTripDetails used idx*2 to derive done/active states,
which assumes PICKUP/DROPOFF always alternate. Now uses buildSegmentActions
for correct action-based progress regardless of route shape.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Fix `advanceMergedProgress` signature and add optimistic update

**Files:**
- Modify: `components/driver/hooks/useRideActions.ts:162-175`
- Modify: `components/driver/CurrentJobCardMerged.tsx:14,24,55-65`
- Modify: `components/DriverPortal.tsx:168`

- [ ] **Step 1: Update `onAdvanceStep` signature in `CurrentJobCardMerged.tsx`**

In `components/driver/CurrentJobCardMerged.tsx`, change the interface prop:

```typescript
// OLD (line 14)
    onAdvanceStep: (rideId: string, currentProgress: number) => void;

// NEW
    onAdvanceStep: (rideId: string, currentProgress: number, actionType: 'PICKUP' | 'DROPOFF') => void;
```

- [ ] **Step 2: Update `handleAction` in `CurrentJobCardMerged.tsx` to pass actionType**

In `components/driver/CurrentJobCardMerged.tsx`, change `handleAction` (lines 55-65):

```typescript
// OLD (line 63)
            onAdvanceStep(ride.id, progress);

// NEW
            onAdvanceStep(ride.id, progress, currentAction?.type ?? 'DROPOFF');
```

- [ ] **Step 3: Fix segment done/current indicator in `CurrentJobCardMerged.tsx`**

In `components/driver/CurrentJobCardMerged.tsx`, add a `useMemo` for segment states after the existing `actions` memo (after line 34):

```typescript
    // Derive per-segment done/active from action-based progress
    const segmentDoneMap = useMemo(() => {
        const map = new Map<number, { allDone: boolean; isCurrent: boolean }>();
        for (let idx = 0; idx < segments.length; idx++) {
            const segActions = actions.filter(a => a.segmentIdx === idx);
            const allDone = segActions.length > 0 && segActions.every(a => {
                const globalIdx = actions.indexOf(a);
                return progress > globalIdx;
            });
            const isCurrent = segActions.some(a => {
                const globalIdx = actions.indexOf(a);
                return progress === globalIdx;
            });
            map.set(idx, { allDone, isCurrent });
        }
        return map;
    }, [actions, progress, segments]);
```

Then in the segment map render (line 118-157), replace the `done`/`current` variables:

```typescript
// OLD (lines 119-120)
                                const done = idx < currentSegmentIdx;
                                const current = idx === currentSegmentIdx;

// NEW
                                const { allDone: done, isCurrent: current } = segmentDoneMap.get(idx) ?? { allDone: false, isCurrent: false };
```

- [ ] **Step 4: Update `advanceMergedProgress` in `useRideActions.ts`**

In `components/driver/hooks/useRideActions.ts`, replace `advanceMergedProgress` (lines 162-175):

```typescript
    /** For merged rides: advance one step (Đã đón or Đã trả). */
    const advanceMergedProgress = (id: string, currentProgress: number, actionType: 'PICKUP' | 'DROPOFF') => {
        const next = currentProgress + 1;
        return runRideAction({
            loadingKey: `merge-step-${id}`,
            optimistic: (rides) =>
                rides.map((r) => (r.id === id ? { ...r, mergedProgress: next } : r)),
            rollback: (rides) =>
                rides.map((r) => (r.id === id ? { ...r, mergedProgress: currentProgress } : r)),
            operation: () => updateRide({ id, mergedProgress: next }),
            successToastKey: actionType === 'PICKUP'
                ? 'driver_toast_merge_step_pick'
                : 'driver_toast_merge_step_drop',
            errorToastKey: 'driver_toast_merge_update_failed',
        });
    };
```

- [ ] **Step 5: Update DriverPortal.tsx `onAdvanceStep` prop type**

In `components/DriverPortal.tsx`, line 168 — no code change needed here because `advanceMergedProgress` is passed directly and its signature now matches. Verify TypeScript compiles:

Run: `npx tsc --noEmit --pretty 2>&1 | head -30`
Expected: No errors related to `advanceMergedProgress` or `onAdvanceStep`.

- [ ] **Step 6: Commit**

```bash
git add components/driver/hooks/useRideActions.ts components/driver/CurrentJobCardMerged.tsx components/DriverPortal.tsx
git commit -m "fix: use actual actionType instead of modulo assumption for merged progress

advanceMergedProgress now receives the real action type from
CurrentJobCardMerged instead of guessing via next%2===1. Also adds
optimistic update for snappier UX and fixes segment done/current
indicator to use action-based progress.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Add role guard to merge-accept route

**Files:**
- Modify: `api/_routes/rideLockRoutes.ts:15`

- [ ] **Step 1: Add `requireStaff` middleware**

In `api/_routes/rideLockRoutes.ts`, change line 15:

```typescript
// OLD
router.post('/merge-accept', mergeAccept);

// NEW
router.post('/merge-accept', requireStaff, mergeAccept);
```

`requireStaff` is already imported at line 8 — verify:

```typescript
// Line 8 currently imports only requireRole:
import { requireRole } from '../_middleware/authorize.js';

// Change to:
import { requireRole, requireStaff } from '../_middleware/authorize.js';
```

- [ ] **Step 2: Verify build**

Run: `npx tsc --noEmit --pretty 2>&1 | head -10`
Expected: No errors.

- [ ] **Step 3: Commit**

```bash
git add api/_routes/rideLockRoutes.ts
git commit -m "fix: add requireStaff middleware to merge-accept route

Prevents unauthenticated or GUEST-role users from calling the
merge-accept endpoint. Controller already has DRIVER-specific
authorization, this adds the route-level safety net.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 5: Remove production console.log leaks and fix comment

**Files:**
- Modify: `services/dataService.ts:3065-3073`
- Modify: `types.ts:170`

- [ ] **Step 1: Remove console.log in `updateRide`**

In `services/dataService.ts`, remove or wrap the 3 console.log calls:

```typescript
// OLD (lines 3065-3066)
    console.log("Updating ride via API - Ride ID:", id);
    console.log("Updating ride via API - Update Data:", requestBody);

// NEW — delete both lines entirely
```

```typescript
// OLD (line 3073)
    console.log("Ride updated successfully - API Response:", dbRide);

// NEW — delete this line entirely
```

- [ ] **Step 2: Fix misleading comment on `mergedProgress` in `types.ts`**

In `types.ts`, replace line 170:

```typescript
// OLD
  /** Driver progress for merged ride: 0..2*segments.length. Even = pick up at segment.from, odd = drop at segment.to. */

// NEW
  /** Driver progress for merged ride: index into the flat action list from buildSegmentActions(segments). 0 = before first action; N = N actions completed. Action types depend on route shape — do NOT assume even=pickup, odd=dropoff. */
```

- [ ] **Step 3: Commit**

```bash
git add services/dataService.ts types.ts
git commit -m "chore: remove production console.log leaks, fix mergedProgress comment

Three unguarded console.log calls in updateRide were flooding
production logs. Also corrects the mergedProgress JSDoc which
described an outdated alternating even/odd model.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 6: Enable per-guest chat for merged rides

**Files:**
- Modify: `components/DriverPortal.tsx:298-309`

- [ ] **Step 1: Add state for selected chat room**

In `components/DriverPortal.tsx`, add state near line 37 (with the other useState declarations):

```typescript
    const [chatRoomNumber, setChatRoomNumber] = useState<string | null>(null);
```

- [ ] **Step 2: Replace the chat section**

In `components/DriverPortal.tsx`, replace lines 298-309:

```typescript
// OLD
            {/* Chat Widget for Driver (hidden for merged rides - roomNumber like "101+205") */}
            {myCurrentRide && showChat && !myCurrentRide.roomNumber?.includes('+') && (
                <ServiceChat
                    serviceType="BUGGY"
                    roomNumber={myCurrentRide.roomNumber}
                    label={`Guest Room ${myCurrentRide.roomNumber}`}
                    autoOpen={true}
                    userRole="staff"
                    onClose={handleCloseChat}
                    fullScreen={true}
                />
            )}

// NEW
            {/* Chat Widget for Driver — single guest or per-guest selector for merged rides */}
            {myCurrentRide && showChat && (() => {
                const rooms = myCurrentRide.roomNumber?.includes('+')
                    ? myCurrentRide.roomNumber.split('+').map(r => r.trim())
                    : [myCurrentRide.roomNumber];
                const activeRoom = chatRoomNumber && rooms.includes(chatRoomNumber)
                    ? chatRoomNumber
                    : rooms[0];

                if (rooms.length > 1 && !chatRoomNumber) {
                    // Show room selector bottom sheet for merged rides
                    return (
                        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={handleCloseChat}>
                            <div
                                className="w-full max-w-md bg-white rounded-t-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] animate-in slide-in-from-bottom duration-300"
                                onClick={e => e.stopPropagation()}
                            >
                                <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3" />
                                <h3 className="font-bold text-base text-gray-900 mb-3">{t('driver_chat_select_guest')}</h3>
                                <div className="space-y-2">
                                    {rooms.map(room => (
                                        <button
                                            key={room}
                                            onClick={() => setChatRoomNumber(room)}
                                            className="w-full text-left px-4 py-3.5 rounded-xl bg-amber-50 hover:bg-amber-100 active:bg-amber-200 border border-amber-200 font-semibold text-amber-900 touch-manipulation active:scale-[0.98] transition-all min-h-[48px]"
                                        >
                                            {t('driver_chat_room_label').replace('{room}', room)}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    );
                }

                return (
                    <ServiceChat
                        serviceType="BUGGY"
                        roomNumber={activeRoom}
                        label={rooms.length > 1
                            ? `${t('driver_chat_room_label').replace('{room}', activeRoom!)}`
                            : `Guest Room ${activeRoom}`}
                        autoOpen={true}
                        userRole="staff"
                        onClose={() => {
                            if (rooms.length > 1) {
                                setChatRoomNumber(null); // back to selector
                            } else {
                                handleCloseChat();
                            }
                        }}
                        fullScreen={true}
                    />
                );
            })()}
```

- [ ] **Step 3: Reset chatRoomNumber when ride changes**

In `components/DriverPortal.tsx`, add an effect after the existing hooks (around line 58):

```typescript
    // Reset chat room selection when current ride changes
    useEffect(() => {
        setChatRoomNumber(null);
    }, [myRideId]);
```

- [ ] **Step 4: Verify build**

Run: `npx tsc --noEmit --pretty 2>&1 | head -20`
Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add components/DriverPortal.tsx
git commit -m "feat: enable per-guest chat for merged rides

Replaces the blanket chat disable for merged rides with a room
selector bottom sheet. Driver can chat with each guest independently
using the existing ServiceChat component and room-number routing.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 7: Add translation keys for new UI strings

**Files:**
- Modify: translation files (find via `grep -r "driver_toast_merge" --include="*.ts"`)

- [ ] **Step 1: Find translation files**

Run: `grep -rl "driver_toast_merge_success" --include="*.ts" --include="*.json" .`
Use the output to identify which files contain translation keys.

- [ ] **Step 2: Add new keys to all language files**

Add these keys to each translation file found:

```
driver_chat_select_guest: "Select guest to chat" / "Chọn khách để nhắn tin" / etc.
driver_chat_room_label: "Room #{room}" / "Phòng #{room}" / etc.
```

(Exact translations depend on the 7 languages already configured.)

- [ ] **Step 3: Commit**

```bash
git add <translation files>
git commit -m "feat: add translation keys for merged ride per-guest chat

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 8: Final verification — full build + test suite

- [ ] **Step 1: Run full test suite**

Run: `npx vitest run`
Expected: All tests PASS, including new tests from Tasks 1-2.

- [ ] **Step 2: Run TypeScript check**

Run: `npx tsc --noEmit`
Expected: No errors.

- [ ] **Step 3: Run dev server and verify no console errors**

Run: `npm run dev`
Open browser devtools, verify no errors related to merge functionality.

- [ ] **Step 4: Manual QA checklist (from spec)**

- [ ] Merge 2 rides cùng pickup + cùng destination
- [ ] Merge 2 rides cùng pickup + khác destination
- [ ] Merge 2 rides khác pickup + cùng destination
- [ ] Chain trip: ride1.dest = ride2.pickup
- [ ] Ride có destination TBD → không hiện merge suggestion
- [ ] Guest count = max capacity → merge suggestion hiện
- [ ] Guest count > max capacity → không hiện
- [ ] Driver reject → suggestion biến mất
- [ ] 2 drivers accept cùng pair → chỉ 1 thành công
- [ ] Guest thấy route detail + room number kia
- [ ] Driver chat riêng từng guest
- [ ] Complete merged ride → cả 2 guest thấy COMPLETED
- [ ] Test trên mobile (iPhone SE, Android mid-range)
