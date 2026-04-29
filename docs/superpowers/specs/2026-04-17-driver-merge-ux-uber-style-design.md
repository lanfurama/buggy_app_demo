# Driver Merged Trip UX — Uber/Grab Style Design

**Date:** 2026-04-17
**Status:** Approved
**Constraint:** Production live, mobile-first (iPhone SE minimum), backward-compatible.

---

## Problem

Current merged trip UI uses segment-based cards ("from → to") which are confusing for drivers. They don't clearly communicate:
- What action to take next (pickup vs dropoff)
- Which guest is involved
- Where to go
- Who is currently on the buggy

## Solution

Replace with Uber/Grab-style vertical timeline showing individual stops, with clear action labels and on-board status.

---

## 1. CurrentJobCardMerged — Vertical Timeline

### Map
- Reduce from `max-h-[35vh]` to `max-h-[25vh]` (~160px)
- Keep existing `DriverNavigationMap` component — no changes to map internals

### Timeline
Replace the segment list with a vertical stop-by-stop timeline derived from `buildSegmentActions()`:

Each stop row contains:
- **Left column** (24px): numbered circle + vertical connector line
  - Done: green filled circle with checkmark
  - Current: blue filled circle with number (no pulse — clean)
  - Future: gray outlined circle with number
  - Vertical line: blue for done→current, gray for future
- **Right column**: stop details
  - **Action label**: "ĐÓN KHÁCH" (blue) or "TRẢ KHÁCH" (emerald) — uppercase, small, bold
  - **Room badge**: `#101` in pill — blue bg for current, gray bg for future, transparent for done
  - **Guest count**: `(2 người)` — small, gray
  - **Location name**: large, bold (15px for current, 13px for future/done)
  - **ETA** (current stop only): `📍 200m · ~1 phút` — blue, small
  - Done stops: muted opacity (0.5), location has strikethrough

### "On-board" Indicator
Between timeline and action button:
- Small bar with rounded corners
- Background: light green (#f0fdf4)
- Content: `🚐 Trên xe: #101 (2 người)` or `🚐 Trên xe: chưa có khách`
- Derived from actions: after a PICKUP action is completed, that guest is on board. After their DROPOFF is completed, they're removed.
- Show comma-separated list: `#101 (2), #205 (1)` when multiple guests on board

### Action Button
Fixed footer (keep current positioning above DriverTabs):
- **PICKUP step**: Blue gradient, text = "Đã đón #101" with subtitle "tại Vsense Cafe · 2 người"
- **DROPOFF step**: Emerald/teal gradient, text = "Đã trả #205" with subtitle "tại Spa Reception · 1 người"
- **Last step (complete)**: Emerald gradient, text = "Hoàn thành chuyến"
- Min-height: 56px, touch-manipulation, active:scale-95
- No transition animation on step change — instant update

### Color Scheme
- PICKUP actions: Blue (#3b82f6)
- DROPOFF actions: Emerald (#10b981)
- Done: Green check (#22c55e)
- Future: Gray (#94a3b8)
- Background: Slate-50 (#f8fafc) instead of amber-50

---

## 2. MergeSuggestionCard — Mini Timeline Preview

Replace the route text display (`routePathDisplay = routePath.join(' → ')`) with a compact vertical timeline:

### Layout
Keep existing card structure (amber theme, header, Accept/Reject buttons). Replace the route section with:

- Each stop is 1 compact row (~24px height):
  - Small circle (12px): blue for pickup, green for dropoff
  - Vertical line connector (2px)
  - Text: "ĐÓN #101 · Vsense Cafe" or "TRẢ #205 · Spa Reception"
  - Font: 12px, semibold
- Max 4-5 stops visible, no scroll needed for typical 2-ride merge

### Data Source
Use `buildSegmentActions(optimalRoute.segments)` to get the stop list, same as CurrentJobCardMerged.

---

## 3. Implementation Notes

### Data flow (no changes needed)
- `buildSegmentActions(segments)` already provides the flat action list with type, location, guests, segmentIdx
- Action button already receives `currentAction.type` and `currentAction.guests`
- Progress tracking already works per-action (not per-segment)

### On-board computation
Derive from actions and progress:
```
onBoard = []
for each action at index < progress:
  if action.type === 'PICKUP': add action.guests to onBoard
  if action.type === 'DROPOFF': remove action.guests from onBoard
```

### Files to modify
- `components/driver/CurrentJobCardMerged.tsx` — full rewrite of JSX, keep hooks/logic
- `components/driver/MergeSuggestionCard.tsx` — replace route display section

### Files NOT changing
- `utils/mergedRideProgress.ts` — buildSegmentActions already correct
- `components/driver/hooks/useRideActions.ts` — logic already correct
- `components/driver/hooks/useDriverMerge.ts` — already correct
- Backend — no changes
- Guest UI — no changes

---

## 4. Translations

New/updated keys needed:
```
driver_pickup_guest: "ĐÓN KHÁCH" / "PICK UP" / etc.
driver_dropoff_guest: "TRẢ KHÁCH" / "DROP OFF" / etc.
driver_onboard: "Trên xe" / "On board" / etc.
driver_onboard_empty: "chưa có khách" / "no passengers" / etc.
driver_picked_up_at: "tại {location} · {count} người" / "at {location} · {count} guests"
driver_dropped_off_at: "tại {location} · {count} người" / "at {location} · {count} guests"
driver_persons: "người" / "persons" / etc.
```
