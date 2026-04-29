# Order Detail Redesign

## Goal

Redesign the staff Order Detail view to reduce visual clutter: compact header, separate chat as slide-up overlay, better space allocation for order content.

## Problem

Current Order Detail has three issues:
1. **Header too large** — gradient card with decorative circles + separate timeline card takes ~200px
2. **Chat embedded inline** — takes 45% of tablet height permanently, squeezing order content
3. **Too many visual elements** — gradient backgrounds, decorative circles, connector lines all compete for attention

## Design

### Header: Compact Sticky Bar

Replace the gradient card + timeline with a single `h-14` white bar:
- Left: Room number (text-xl, font-semibold, font-serif)
- Right: Status badge + Type badge (small pills)
- Border-bottom separator
- **Remove timeline entirely** — status badge already communicates Pending/Confirmed/Completed

On mobile layout: skip OrderInfo entirely since MobileDetailView already has a top bar showing room + badges.

### Content Area: Full Space for Order

Scrollable area takes all remaining space between header and bottom bar:
- OrderItemsList (unchanged — already clean)
- Order note (if exists)
- Metadata row: date + time in small gray text at bottom

### Chat: Slide-Up Overlay

Instead of embedded inline chat:
- Bottom action bar has two buttons side by side: Chat (outline style) + Action (gradient)
- Pressing Chat button slides up a panel covering the content area (not the header or bottom bar)
- Panel contains ServiceChat with `inline={true}`
- Close button (X) in panel header dismisses it
- Chat state (open/closed) managed via `useState` in OrderDetail

### Bottom Action Bar

Always visible at bottom:
- Left: Chat button (outline orange, icon + text)
- Right: Action button (Confirm = orange gradient, Complete = emerald gradient)
- When status is COMPLETED: only Chat button, no action button

### Layout Structure

**Tablet** (`layout="tablet"`):
```
flex flex-col h-full
├── OrderInfo (h-14 sticky bar)        — compact header
├── div.flex-1.overflow-y-auto         — scrollable content
│   ├── OrderItemsList
│   └── metadata (date/time)
├── chat overlay (conditional)         — absolute positioned over content
└── bottom bar (p-3, border-t)         — chat btn + action btn
```

**Mobile** (`layout="mobile"`):
```
flex flex-col h-full bg-[#fafafa]
├── div.flex-1.overflow-y-auto         — scrollable content (no OrderInfo)
│   ├── OrderItemsList
│   └── metadata (date/time)
├── chat overlay (conditional)         — absolute positioned over content
└── bottom bar (p-3, border-t)         — chat btn + action btn
```

## Files Changed

| File | Change |
|------|--------|
| `components/staff/components/OrderInfo.tsx` | Rewrite: gradient card + timeline → compact h-14 bar |
| `components/staff/components/OrderDetail.tsx` | Rewrite: remove inline chat, add chat overlay + chat button in bottom bar, restructure layout |

## Files Unchanged

- `OrderItemsList.tsx` — already clean, no changes needed
- `staffUtils.ts` — no changes
- `MasterDetailLayout.tsx` — no changes (passes same props)
- `MobileDetailView.tsx` — no changes (passes same props)
