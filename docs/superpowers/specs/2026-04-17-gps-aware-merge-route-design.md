# GPS-Aware Merge Route — Design Spec

**Date:** 2026-04-17
**Status:** Approved
**Constraint:** Production live — backward-compatible, no DB schema changes.

---

## Problem

`calculateOptimalMergeRoute` runs TSP on 4 stops (2 pickups + 2 destinations) but ignores driver's current GPS position. Route may send driver to a far pickup first instead of the nearest one.

## Solution

Add driver GPS coordinates as the starting point in route calculation. TSP optimizes `driver → stop1 → stop2 → ... → stopN`, naturally prioritizing the nearest pickup.

## Changes

### 1. `useDriverGps` — expose raw coordinates

Currently returns `{ location, gpsStatus, retryGps }` where `location` is a string label. Need to also expose `{ driverCoords: { lat: number; lng: number } | null }`.

**File:** `components/driver/hooks/useDriverGps.ts`
- Add `driverCoords` state (useState)
- Update in `handleLocationUpdate` alongside `setLocation`
- Return in hook result

### 2. `useDriverData` — pass through driverCoords

**File:** `components/driver/hooks/useDriverData.ts`
- Destructure `driverCoords` from `useDriverGps`
- Return in hook result

### 3. `DriverPortal` — pass driverCoords to useDriverMerge

**File:** `components/DriverPortal.tsx`
- Destructure `driverCoords` from `useDriverData`
- Pass to `useDriverMerge`

### 4. `useDriverMerge` — pass driverCoords to route calculation + compute real ETA

**File:** `components/driver/hooks/useDriverMerge.ts`
- Accept `driverCoords` param
- Pass to `calculateOptimalMergeRoute`
- Use `calculateETAFromDriverToPickup` for real ETA instead of hardcoded 5

### 5. `calculateOptimalMergeRoute` — use driver position as TSP start

**File:** `services/mergeRideService.ts`
- Add `driverPosition: { lat: number; lng: number } | null` param
- In TSP permutation: calculate total distance as `driver → route[0] → route[1] → ...` instead of just `route[0] → route[1] → ...`
- Fallback branches (same-route, missing-coords): use driverPosition to order pickups if available
- When driverPosition is null: behave exactly as before (backward-compatible)

### 6. Tests — update with driverPosition param

**File:** `services/mergeRideService.test.ts`
- Add tests: driver near pickup A → route starts with A
- Add tests: driver near pickup B → route starts with B
- Add tests: driverPosition null → same behavior as before
- Update existing tests to pass `null` as driverPosition (backward-compat)

## Not changing
- Backend `merge-accept` API — trusts client segments
- DB schema — no changes
- `buildSegmentActions` — already correct
- Guest UI — no changes
