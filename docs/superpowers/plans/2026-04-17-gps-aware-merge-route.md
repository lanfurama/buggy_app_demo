# GPS-Aware Merge Route — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add driver GPS position as TSP starting point so merge route prioritizes the nearest pickup, and compute real ETA instead of hardcoded 5 minutes.

**Architecture:** Thread driver coords from `useDriverGps` → `useDriverData` → `DriverPortal` → `useDriverMerge` → `calculateOptimalMergeRoute`. No backend or DB changes.

**Tech Stack:** React 19, TypeScript, Vitest

---

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `components/driver/hooks/useDriverGps.ts` | Modify | Expose `driverCoords` state |
| `components/driver/hooks/useDriverData.ts` | Modify | Pass through `driverCoords` |
| `components/DriverPortal.tsx` | Modify | Pass `driverCoords` to `useDriverMerge` |
| `components/driver/hooks/useDriverMerge.ts` | Modify | Accept `driverCoords`, pass to route calc, compute real ETA |
| `services/mergeRideService.ts` | Modify | Add `driverPosition` param to `calculateOptimalMergeRoute` |
| `services/mergeRideService.test.ts` | Modify | Add GPS-aware route tests, update existing tests |

---

## Task 1: Add `driverPosition` param to `calculateOptimalMergeRoute` + tests

**Files:**
- Modify: `services/mergeRideService.ts`
- Modify: `services/mergeRideService.test.ts`

- [ ] **Step 1: Write failing tests for GPS-aware routing**

Append to `services/mergeRideService.test.ts`:

```typescript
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

  it('driverPosition null: behaves same as before', () => {
    const r1 = makeRide({ id: '1', pickup: 'Lobby', destination: 'Beach', roomNumber: '101' });
    const r2 = makeRide({ id: '2', pickup: 'Lobby', destination: 'Spa', roomNumber: '205' });
    const resultWithNull = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist, null);
    const resultWithout = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist);

    expect(resultWithNull.routePath).toEqual(resultWithout.routePath);
    expect(resultWithNull.segments).toEqual(resultWithout.segments);
  });
});
```

- [ ] **Step 2: Run tests — expect new tests to fail (param not accepted yet)**

Run: `npx vitest run services/mergeRideService.test.ts`

- [ ] **Step 3: Add `driverPosition` param to `calculateOptimalMergeRoute`**

In `services/mergeRideService.ts`, update the function signature (line 35-46):

```typescript
export const calculateOptimalMergeRoute = (
  ride1: RideRequest,
  ride2: RideRequest,
  resolveLocationCoordinates: (locationName: string) => Coord | null,
  calculateDistance: (a: Coord, b: Coord) => number,
  driverPosition?: Coord | null
): {
  pickup: string;
  destination: string;
  routePath: string[];
  segments: RouteSegment[];
  isChainTrip: boolean;
} => {
```

Then in the TSP permutation section (around line 173-191), update the distance calculation to include driver → first stop:

```typescript
  permutations(allPoints).forEach((route) => {
    // Pickup must come before destination for both rides
    if (
      route.indexOf(ride1.pickup) > route.indexOf(ride1.destination) ||
      route.indexOf(ride2.pickup) > route.indexOf(ride2.destination)
    ) {
      return;
    }

    let currentDistance = 0;

    // Include distance from driver position to first stop
    if (driverPosition) {
      const firstStopCoords = getLocationCoords(route[0]);
      if (firstStopCoords?.lat != null) {
        currentDistance += calculateDistance(driverPosition, {
          lat: firstStopCoords.lat!,
          lng: firstStopCoords.lng!,
        });
      }
    }

    for (let i = 0; i < route.length - 1; i++) {
      currentDistance += getDistance(route[i], route[i + 1]);
    }

    if (currentDistance < minDistance) {
      minDistance = currentDistance;
      bestRoute = route;
    }
  });
```

Also update the missing-coords fallback (lines 94-138) to use driver position for ordering when available:

```typescript
  // Missing coordinates → fall back to chain, but use driver position
  // to decide which ride to do first if available
  if (
    !pickup1Coords?.lat ||
    !dest1Coords?.lat ||
    !pickup2Coords?.lat ||
    !dest2Coords?.lat
  ) {
    let baseRide = ride1.timestamp <= ride2.timestamp ? ride1 : ride2;
    let otherRide = ride1.timestamp <= ride2.timestamp ? ride2 : ride1;

    // If we have driver position and at least both pickup coords, pick nearest pickup first
    if (driverPosition && pickup1Coords?.lat && pickup2Coords?.lat) {
      const dist1 = calculateDistance(driverPosition, { lat: pickup1Coords.lat!, lng: pickup1Coords.lng! });
      const dist2 = calculateDistance(driverPosition, { lat: pickup2Coords.lat!, lng: pickup2Coords.lng! });
      baseRide = dist1 <= dist2 ? ride1 : ride2;
      otherRide = dist1 <= dist2 ? ride2 : ride1;
    }

    return {
      pickup: baseRide.pickup,
      destination: otherRide.destination,
      routePath: [
        baseRide.pickup,
        baseRide.destination,
        otherRide.pickup,
        otherRide.destination,
      ],
      segments: [
        {
          from: baseRide.pickup,
          to: baseRide.destination,
          onBoard: [
            {
              name: baseRide.guestName,
              roomNumber: baseRide.roomNumber,
              count: baseRide.guestCount || 1,
            },
          ],
        },
        {
          from: otherRide.pickup,
          to: otherRide.destination,
          onBoard: [
            {
              name: otherRide.guestName,
              roomNumber: otherRide.roomNumber,
              count: otherRide.guestCount || 1,
            },
          ],
        },
      ],
      isChainTrip: false,
    };
  }
```

- [ ] **Step 4: Run tests — all should pass**

Run: `npx vitest run services/mergeRideService.test.ts`

- [ ] **Step 5: Commit**

```bash
git add services/mergeRideService.ts services/mergeRideService.test.ts
git commit -m "feat: add driverPosition to calculateOptimalMergeRoute for GPS-aware routing

TSP now includes distance from driver's current GPS position to the
first stop, naturally prioritizing the nearest pickup. Falls back to
previous behavior when driverPosition is null.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Expose `driverCoords` from `useDriverGps` through to `useDriverMerge`

**Files:**
- Modify: `components/driver/hooks/useDriverGps.ts`
- Modify: `components/driver/hooks/useDriverData.ts`
- Modify: `components/DriverPortal.tsx`
- Modify: `components/driver/hooks/useDriverMerge.ts`

- [ ] **Step 1: Add `driverCoords` state to `useDriverGps`**

In `components/driver/hooks/useDriverGps.ts`:

After line 28 (`const [location, setLocation] = useState<string>('…');`), add:
```typescript
  const [driverCoords, setDriverCoords] = useState<{ lat: number; lng: number } | null>(null);
```

In `handleLocationUpdate` (line 62-86), after `setLocation(findNearestName(latitude, longitude));` (line 72), add:
```typescript
      setDriverCoords({ lat: latitude, lng: longitude });
```

Update return (line 225):
```typescript
  return { location, gpsStatus, retryGps, driverCoords };
```

- [ ] **Step 2: Pass through `useDriverData`**

In `components/driver/hooks/useDriverData.ts`:

Destructure (line 35):
```typescript
  const { location, gpsStatus, retryGps, driverCoords } = useDriverGps(locations);
```

Add to return (after line 49):
```typescript
    driverCoords,
```

- [ ] **Step 3: Pass to `useDriverMerge` in `DriverPortal`**

In `components/DriverPortal.tsx`, update destructure from `useDriverData` (line 41):
```typescript
  const { driverInfo, refreshDriverInfo, retryGps, locations, schedules, currentTime, currentDriverId, currentDriverActualId, driverCoords } = useDriverData();
```

Update `useDriverMerge` call (line 57):
```typescript
  const { mergeSuggestion, acceptMerge, rejectMerge, isMerging } = useDriverMerge(pendingRides, locations, setRides, setMyRideId, currentDriverActualId, driverCoords);
```

- [ ] **Step 4: Update `useDriverMerge` to use driverCoords**

In `components/driver/hooks/useDriverMerge.ts`:

Update function signature (line 60-66):
```typescript
export const useDriverMerge = (
    pendingRides: RideRequest[],
    locations: Location[],
    setRides: Dispatch<SetStateAction<RideRequest[]>>,
    setMyRideId: Dispatch<SetStateAction<string | null>>,
    currentDriverActualId: string | null,
    driverCoords: { lat: number; lng: number } | null
) => {
```

Update `mergeSuggestion` useMemo (line 89-102) to pass driverCoords:
```typescript
    const mergeSuggestion: MergeSuggestion | null = useMemo(() => {
        if (pendingRides.length < 2) return null;
        for (let i = 0; i < pendingRides.length; i++) {
            for (let j = i + 1; j < pendingRides.length; j++) {
                const r1 = pendingRides[i];
                const r2 = pendingRides[j];
                if (!canCombineRides(r1, r2, maxVehicleCapacity)) continue;
                if (dismissedPairKeys.has(pairKeyOf(r1.id, r2.id))) continue;
                const optimalRoute = calculateOptimalMergeRoute(r1, r2, resolveCoord, calcDist, driverCoords);
                return { ride1: r1, ride2: r2, optimalRoute };
            }
        }
        return null;
    }, [pendingRides, dismissedPairKeys, resolveCoord, calcDist, maxVehicleCapacity, driverCoords]);
```

Update `acceptMerge` (line 104-182) to compute real ETA. Add import at top:
```typescript
import { resolveLocationCoordinates, calculateDistance, calculateETAFromDriverToPickup } from '../../../services/locationService';
```

In `acceptMerge`, replace the hardcoded `eta: 5` (line 139):
```typescript
                    eta: calculateETAFromDriverToPickup(
                        driverCoords?.lat,
                        driverCoords?.lng,
                        optimalRoute.pickup,
                        locations
                    ) ?? 5,
```

Note: `calculateETAFromDriverToPickup` is already imported from `locationService` — check if it's already in imports, if not add it. The `resolveLocationCoordinates` and `calculateDistance` are already imported at line 6.

- [ ] **Step 5: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1 | grep -E "(useDriverGps|useDriverData|DriverPortal|useDriverMerge|mergeRideService)" | head -10`
Expected: No errors in our changed files.

- [ ] **Step 6: Run tests**

Run: `npx vitest run services/mergeRideService.test.ts utils/mergedRideProgress.test.ts`
Expected: All pass.

- [ ] **Step 7: Commit**

```bash
git add components/driver/hooks/useDriverGps.ts components/driver/hooks/useDriverData.ts components/DriverPortal.tsx components/driver/hooks/useDriverMerge.ts
git commit -m "feat: thread driver GPS coords through merge flow for GPS-aware routing

useDriverGps now exposes raw driverCoords alongside the location label.
Coords flow through useDriverData → DriverPortal → useDriverMerge →
calculateOptimalMergeRoute. ETA is now computed from actual driver-to-
pickup distance instead of hardcoded 5 minutes.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```
