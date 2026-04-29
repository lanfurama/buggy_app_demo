# Staff Module Mobile/Tablet UX Redesign

**Date:** 2026-04-17
**Status:** Approved
**Scope:** UX/UI redesign only (no new features)
**Inspiration:** Uber Eats Kitchen (base) + Grab Merchant (elements)

## Overview

Redesign the Staff Portal module for optimal mobile and tablet experience. Staff use phones while moving around the resort and tablets at stations. The current UI has poor mobile usability: tiny touch targets, hidden chat panel, cramped filters, and dense information display.

## Target Devices

- **Mobile** (< 768px): Staff personal phones, one-handed use while walking
- **Tablet** (>= 768px): Resort-issued tablets at stations

## Current Problems

1. Filter bar overflows horizontally on mobile, hard to use
2. OrderDetailModal hides chat panel entirely on mobile (`hidden md:flex`)
3. Action buttons too small for touch (< 44px)
4. Information too dense on cards, hard to scan quickly
5. No gesture support (swipe, pull-to-refresh)
6. Modal overlay pattern disrupts flow on mobile

---

## Section 1: Navigation & Layout Architecture

### Mobile (< 768px)

- **Bottom tab bar** replaces sticky filter bar on top:
  - Tab 1: **Orders** (active requests with badge count)
  - Tab 2: **History** (completed requests)
  - Tab 3: **AI Chat** (replaces current floating button)
- Header compact: role badge + notification bell + avatar/logout only
- Department filter: **horizontal chips** below header, scroll-snap, min 44px height

### Tablet (>= 768px)

- **Master-detail persistent layout**: left panel (~40%) request list, right panel (~60%) order detail + inline chat
- Department filter inside left panel header
- Active/History toggle inside left panel
- No modal overlay — select item on left, detail appears on right immediately
- Empty state on right panel: summary stats when no item selected

### Both

- Remove layout toggle (card/list) — mobile always uses cards, tablet always uses list (left) + detail (right)
- Remove `max-w-7xl` container — full-width to maximize screen real estate

---

## Section 2: Mobile Card Redesign

### Card Layout

- **Room number**: 28px bold, primary visual anchor
- **Status indicator**: full-width color bar at top of card (amber = Pending, blue = Confirmed) replacing small tag
- **Wait time**: prominent display next to room number, turns red when urgent (>15min)
- **Order items**: show max 2 items + "+N more" to keep cards compact
- **Department type**: icon + small text below room number

### Action Buttons

- **Full-width, min height 48px** (meets 44px+ touch target standard)
- **Swipe right** → Confirm (Pending) or Complete (Confirmed) — primary gesture
- Tap button kept as fallback
- **Swipe left** → open Chat with guest
- Peek animation on new cards to hint swipe capability

### Urgent Requests

- **4px red left border** + subtle pulse animation
- Auto-sort to top (keep existing logic)

### Card Tap Behavior

- Slide transition to **detail view** (full screen, not modal overlay)
- Back gesture (edge swipe) or back button to return to list
- Detail view includes chat panel below (no longer hidden on mobile)

---

## Section 3: Tablet Master-Detail Layout

### Left Panel (list ~40% width)

- Compact list items showing: room number, department icon, status badge, wait time, items summary
- Selected item: indigo left border 3px + subtle background highlight
- Pull-to-refresh at top of list
- Pending requests auto-sort to top, urgent items have red indicator
- Independent scroll, does not affect right panel

### Right Panel (detail + chat ~60% width)

- **Top section (~55%)**: Order detail — room info, full item list, order note, timestamps
- **Bottom section (~45%)**: Inline chat with guest (always visible, no toggle needed)
- **Sticky bottom action bar**: Confirm/Complete button full-width
- Resizable divider between detail and chat (nice-to-have)

### Empty State (no request selected)

- Display summary: total pending, total confirmed, department breakdown
- Message: "Select a request to view details"

### Transitions

- Right panel content fade-in (150ms) when selecting item, no slide animation on tablet

---

## Section 4: Header & Responsive Breakpoints

### Mobile Header (< 768px)

- Height: ~48px, compact
- Left: department icon + role text (truncate if long)
- Right: notification bell (with red badge count) + avatar circle (tap → logout)
- **Not sticky** — scrolls with content since bottom tab bar provides persistent navigation, freeing vertical space

### Tablet Header (>= 768px)

- Sticky at top
- Left: role display + department
- Right: notification bell + user name + logout button

### Breakpoints

- `< 768px` → Mobile layout (single column + bottom tabs)
- `>= 768px` → Tablet layout (master-detail, no bottom tabs)
- Remove current `lg`, `2xl` grid column breakpoints (no card grid needed)

### Bottom Tab Bar (mobile only)

- Fixed bottom, height 56px, `safe-area-inset-bottom` for notch phones
- 3 tabs: Orders (list icon), History (clock icon), AI Chat (sparkles icon)
- Active tab: filled icon + label; inactive: outline icon only
- Red badge on Orders tab when new pending requests arrive

---

## Section 5: Order Detail View (Mobile)

### Navigation

- **Slide-in from right** (transform translateX), back swipe from left edge to return
- Top bar: back arrow + "Room {number}" + department badge + status badge

### Layout

- **Order Info section**: room, guest name (if available), created time, wait time
- **Items list**: full list, one item per row (not small chips like card view)
- **Order note**: highlighted box if present
- **Chat section**: collapsible, default open, independent scroll
  - Header "Chat with Guest" + unread badge
  - Tap to collapse/expand
  - Auto-expand + scroll to latest when unread messages exist

### Action Bar

- Sticky bottom, full-width Confirm or Complete button (min 52px height)
- Always visible, pushes up when keyboard opens (for chat input)

### vs. Current Implementation

- Current: modal overlay full-screen, chat completely hidden on mobile
- New: navigation-based (slide in), chat always present, larger action buttons

---

## Files Affected

### Components to Modify
- `components/staff/StaffPortal.tsx` — main layout restructure (mobile vs tablet)
- `components/staff/components/StaffHeader.tsx` — compact mobile header
- `components/staff/components/StaffFilters.tsx` — department chips + move into left panel on tablet
- `components/staff/components/StaffRequestCard.tsx` — card redesign + swipe support
- `components/staff/components/StaffListItem.tsx` — compact list item for tablet left panel
- `components/staff/components/OrderDetailModal.tsx` — convert to detail view (non-modal)

### New Components
- `components/staff/components/BottomTabBar.tsx` — mobile bottom navigation
- `components/staff/components/MasterDetailLayout.tsx` — tablet split view container
- `components/staff/components/MobileDetailView.tsx` — slide-in detail for mobile
- `components/staff/components/EmptyDetailState.tsx` — tablet right panel empty state

### Hooks to Modify/Add
- `components/staff/hooks/useStaffFilters.ts` — remove layoutView, adapt for new navigation
- New: `components/staff/hooks/useSwipeGesture.ts` — swipe left/right detection
- New: `components/staff/hooks/useResponsiveLayout.ts` — mobile vs tablet detection

### No Changes
- `components/staff/services/staffService.ts` — no API changes
- `components/staff/services/staffUtils.ts` — keep utility functions as-is
- `components/staff/hooks/useStaffRequests.ts` — no data logic changes
- `components/staff/hooks/useStaffToasts.ts` — keep toast system
- `components/staff/hooks/useStaffChat.ts` — keep chat logic
