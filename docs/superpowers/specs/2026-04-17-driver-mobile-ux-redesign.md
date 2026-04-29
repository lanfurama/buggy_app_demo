# Driver Module Mobile UX Redesign

**Date:** 2026-04-17
**Goal:** Toi uu hoa giao dien driver module cho mobile, toi da hoa content height theo phong cach Uber/Grab driver app.

---

## 1. Current Problems

- Header chiem ~120px vertical space (avatar, rating, vehicle, GPS, language, notification, logout)
- Bottom nav bar (DriverTabs) chiem ~60px nua
- Content area bi ep giua header va bottom nav, chi con ~65% screen height
- Khong co map background — map chi hien trong CurrentJobCard khi co active job
- Layout khong giong cac ride-hailing app ma driver da quen (Uber, Grab)

## 2. Design Overview

### Layout Structure

```
+-----------------------------+
| [Av] DriverName [V12] [Bell]|  <- Compact header (~48px)
+-----------------------------+
|                             |
|        Leaflet Map          |  <- Full-screen background
|      (driver location,      |
|       pickup/dropoff pins)  |
|                             |
|                             |
+-----------------------------+  <- Bottom sheet (draggable)
| * Online    Requests|History|  <- Sheet header (always visible)
|-----------------------------|
|  [RideRequestCard]          |
|  [RideRequestCard]          |
|  ...scrollable...           |
+-----------------------------+
```

### Space Improvement

- **Before:** Header ~120px + Bottom nav ~60px = ~180px lost
- **After:** Compact header ~48px + Bottom sheet header ~52px = ~100px fixed, but sheet expands to ~85% screen
- **Net gain:** ~80px more content height at half-snap, full map visibility at collapsed snap

## 3. Component Changes

### 3.1 Compact Header (new: `DriverHeaderCompact.tsx`)

Replaces current `DriverHeader.tsx`. Single row, ~48px height.

**Layout (left to right):**
- Avatar circle (32px) — tap opens `ProfileDrawer`
- Driver name (truncated, max ~120px)
- GPS status dot (8px, color-coded: green/yellow/red)
- Vehicle selector pill (tap opens `VehicleSwitchSheet`) — e.g. "V12"
- Notification bell icon (with badge count)

**Styling:**
- `bg-emerald-900/95 backdrop-blur-sm`
- `h-12` with safe-area-inset-top padding
- `px-3 flex items-center gap-2`
- Semi-transparent so map peeks through slightly

### 3.2 Profile Drawer (new: `ProfileDrawer.tsx`)

Slide-in drawer from left, triggered by avatar tap. Contains everything removed from header:

- Driver avatar (large) + name + rating stars
- Schedule section
- Language switcher (EN/VI)
- Logout button with confirm

**Styling:**
- `w-72 h-full bg-white shadow-2xl`
- Slide from left with `transform transition-transform duration-300`
- Backdrop overlay `bg-black/40` to close on tap outside

### 3.3 Map Background (new: `DriverMapBackground.tsx`)

Full-screen Leaflet map, always visible behind bottom sheet.

**Behavior:**
- Shows driver's current GPS location (centered)
- When active job: shows pickup/dropoff markers + route line
- When no job: shows driver location only with nearby resort landmarks
- Map interaction disabled when bottom sheet is at expanded snap (to prevent scroll conflicts)
- Reuses logic from existing `DriverNavigationMap.tsx`

**Styling:**
- `absolute inset-0` (full screen, behind everything)
- `z-0` — lowest layer
- Top padding to account for compact header

### 3.4 Bottom Sheet (new: `DriverBottomSheet.tsx`)

Core new component. Replaces both `DriverTabs.tsx` (bottom nav) and the main content scroll area.

**Snap Points:**
1. **Collapsed (~15% screen height):**
   - Shows: drag handle + online/offline toggle + summary text ("3 rides pending")
   - Use case: driving, quick glance
2. **Half (~50% screen height):**
   - Shows: sheet header + 1-2 ride cards
   - Use case: waiting, browsing rides while seeing map
3. **Expanded (~85% screen height):**
   - Shows: full scrollable list of rides or history
   - Use case: detailed browsing, history review

**Sheet Header (always visible at all snap points):**
- Drag handle bar (centered, 40x4px, `bg-gray-300 rounded-full`)
- Row: Online/Offline toggle (left) + Tab pills "Requests | History" (right)
- Online toggle: pill shape, green when online, gray when offline, with text label
- Tab pills: `bg-gray-100 rounded-full p-1` container, active tab `bg-white shadow-sm rounded-full`

**Drag Behavior:**
- CSS `touch-action: none` on handle area
- Snap with `transition-transform duration-300 ease-out`
- Velocity-based snap: fast swipe goes to next snap point, slow drag snaps to nearest
- Implementation: `useBottomSheet.ts` custom hook managing touch events + snap logic

**Content Area:**
- Scrollable when at expanded snap point
- Scroll disabled at collapsed/half snap (drag gesture takes priority)
- `overflow-y: auto` only when expanded, `overflow: hidden` otherwise

### 3.5 Modified Existing Components

**RideRequestCard.tsx:**
- No structural changes
- Remove `sm:rounded-xl sm:shadow` responsive variants (always card style now)
- Add `rounded-xl mx-3 mb-2 shadow-sm` for consistent card appearance inside sheet

**CurrentJobCard.tsx:**
- Remove embedded map (map is now background)
- Keep trip info, guest details, action buttons
- Slightly more compact padding

**CurrentJobCardMerged.tsx:**
- Same treatment as CurrentJobCard — remove embedded map

**HistoryRideCard.tsx:**
- No changes needed, already compact

**DriverPortal.tsx:**
- Major refactor of layout structure
- Remove DriverHeader, replace with DriverHeaderCompact
- Remove DriverTabs (bottom nav)
- Add DriverMapBackground as base layer
- Add DriverBottomSheet containing all ride content
- Add ProfileDrawer

**CreateRideModal.tsx:**
- No changes — stays as overlay modal

**FAB (Create Ride Button):**
- Reposition: sits above bottom sheet at collapsed snap
- `position: absolute`, bottom tracks sheet top position
- Stays on right side, same size

## 4. New Hook: `useBottomSheet.ts`

Manages bottom sheet drag interaction and snap points.

**State:**
- `snapPoint`: 'collapsed' | 'half' | 'expanded'
- `sheetY`: current Y position (px from bottom)
- `isDragging`: boolean

**Config:**
- `snapPoints`: array of 3 heights (calculated from viewport: 15%, 50%, 85%)
- `defaultSnap`: 'half'

**Touch handling:**
- `onTouchStart` — record start Y, set isDragging
- `onTouchMove` — update sheetY, prevent body scroll
- `onTouchEnd` — calculate velocity, snap to nearest/next point

**Exported:**
- `snapPoint`, `sheetY`, `isDragging`
- `snapTo(point)` — programmatic snap
- `bindDragHandle` — spread onto drag handle element (touch event handlers)

## 5. New Hook: `useMapBackground.ts`

Manages map state in coordination with bottom sheet and active ride.

**Behavior:**
- Centers on driver GPS by default
- When ride accepted: fits bounds to show driver + pickup
- When on trip: fits bounds to show driver + dropoff
- Disables map interaction when sheet is expanded (prevents scroll conflict)

## 6. Layout Hierarchy (z-index)

```
z-0:  DriverMapBackground (full screen)
z-10: DriverBottomSheet (draggable overlay)
z-20: DriverHeaderCompact (fixed top)
z-30: FAB create ride button
z-40: ProfileDrawer + backdrop (when open)
z-50: Modals (CreateRideModal, VehicleSwitchSheet)
```

## 7. Animations & Transitions

- **Bottom sheet snap:** `transition: transform 300ms cubic-bezier(0.25, 1, 0.5, 1)` (ease-out bounce)
- **Profile drawer:** `transition: transform 300ms ease-in-out` (slide from left)
- **Backdrop:** `transition: opacity 200ms ease`
- **Online toggle:** `transition: background-color 200ms, transform 200ms` (slide + color)
- **Tab switch:** content cross-fade `opacity 150ms`

## 8. Safe Area Handling

- Header: `padding-top: max(8px, env(safe-area-inset-top))`
- Bottom sheet collapsed position: accounts for `env(safe-area-inset-bottom)`
- FAB: positioned relative to sheet, inherits safe area

## 9. Files Changed Summary

### New Files
| File | Purpose |
|------|---------|
| `components/driver/DriverHeaderCompact.tsx` | Compact single-row header |
| `components/driver/ProfileDrawer.tsx` | Slide-out profile/settings drawer |
| `components/driver/DriverMapBackground.tsx` | Full-screen map background |
| `components/driver/DriverBottomSheet.tsx` | Draggable bottom sheet with snap points |
| `components/driver/hooks/useBottomSheet.ts` | Bottom sheet drag/snap logic |
| `components/driver/hooks/useMapBackground.ts` | Map state coordination |

### Modified Files
| File | Changes |
|------|---------|
| `components/DriverPortal.tsx` | Layout restructure — new hierarchy with map + sheet |
| `components/driver/CurrentJobCard.tsx` | Remove embedded map |
| `components/driver/CurrentJobCardMerged.tsx` | Remove embedded map |
| `components/driver/RideRequestCard.tsx` | Adjust card styling for sheet context |

### Deprecated (no longer rendered, keep files)
| File | Reason |
|------|---------|
| `components/driver/DriverHeader.tsx` | Replaced by DriverHeaderCompact |
| `components/driver/DriverTabs.tsx` | Replaced by DriverBottomSheet tabs |

## 10. Out of Scope

- Backend/API changes — none needed
- Hook logic changes (useRides, useRideActions, etc.) — data layer unchanged
- Desktop/tablet layout — this spec targets mobile only
- Chat widget — stays as-is, opens as overlay
- CreateRideModal — stays as-is
- VehicleSwitchSheet — stays as-is
