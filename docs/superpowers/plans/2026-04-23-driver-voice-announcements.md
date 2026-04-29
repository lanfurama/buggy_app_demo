# Driver Voice Announcements Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Vietnamese voice announcements to the driver module using the Web Speech API, notifying drivers of ride events (new requests, pickups, dropoffs, merges, chat messages).

**Architecture:** Three-module design — `voiceTemplates.ts` (pure template map), `useVoiceSynthesis.ts` (Web Speech API wrapper), `useDriverVoice.ts` (bridge). Integrated into existing `useRideActions`, `useRides`, and `useDriverMerge` hooks via `announceRideEvent()` calls after successful actions.

**Tech Stack:** Web Speech API (SpeechSynthesis), React hooks, TypeScript

**Spec:** `docs/superpowers/specs/2026-04-23-driver-voice-announcements-design.md`

---

### Task 1: Voice Templates (`utils/voiceTemplates.ts`)

**Files:**
- Create: `utils/voiceTemplates.ts`

- [ ] **Step 1: Create voice templates file**

```ts
// utils/voiceTemplates.ts

export type VoiceEvent =
  // Single ride
  | 'NEW_RIDE_REQUEST'
  | 'RIDE_ACCEPTED'
  | 'GUEST_PICKED_UP'
  | 'GUEST_DROPPED_OFF'
  | 'RIDE_CANCELLED'
  // Merged ride
  | 'MERGE_SUGGESTION'
  | 'MERGE_ACCEPTED'
  | 'MERGED_GUEST_PICKED_UP'
  | 'MERGED_GUEST_DROPPED_OFF'
  | 'MERGED_ALL_COMPLETED'
  // Other
  | 'NEW_CHAT_MESSAGE';

export interface VoiceParams {
  roomNumber?: string;
  pickup?: string;
  destination?: string;
  roomNumberA?: string;
  roomNumberB?: string;
}

export const VOICE_TEMPLATES: Record<VoiceEvent, (p: VoiceParams) => string> = {
  NEW_RIDE_REQUEST: (p) =>
    `Có khách phòng ${p.roomNumber} muốn đi từ ${p.pickup} đến ${p.destination}`,
  RIDE_ACCEPTED: (p) =>
    `Bạn đã nhận chuyến, đón khách phòng ${p.roomNumber} tại ${p.pickup}`,
  GUEST_PICKED_UP: (p) =>
    `Đã đón khách phòng ${p.roomNumber}, đang đến ${p.destination}`,
  GUEST_DROPPED_OFF: (p) =>
    `Đã trả khách phòng ${p.roomNumber} tại ${p.destination}, cảm ơn bạn`,
  RIDE_CANCELLED: (p) =>
    `Chuyến phòng ${p.roomNumber} đã bị hủy`,
  MERGE_SUGGESTION: (p) =>
    `Có gợi ý ghép chuyến: phòng ${p.roomNumberA} và phòng ${p.roomNumberB}, cùng đi ${p.destination}`,
  MERGE_ACCEPTED: (p) =>
    `Đã ghép chuyến, đón khách phòng ${p.roomNumberA} và ${p.roomNumberB}`,
  MERGED_GUEST_PICKED_UP: (p) =>
    `Đã đón khách phòng ${p.roomNumber}`,
  MERGED_GUEST_DROPPED_OFF: (p) =>
    `Đã trả khách phòng ${p.roomNumber}`,
  MERGED_ALL_COMPLETED: () =>
    `Đã hoàn thành tất cả chuyến ghép, cảm ơn bạn`,
  NEW_CHAT_MESSAGE: (p) =>
    `Có tin nhắn mới từ khách phòng ${p.roomNumber}`,
};
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit utils/voiceTemplates.ts`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add utils/voiceTemplates.ts
git commit -m "feat(driver-voice): add voice event templates for Vietnamese announcements"
```

---

### Task 2: Voice Synthesis Hook (`components/driver/hooks/useVoiceSynthesis.ts`)

**Files:**
- Create: `components/driver/hooks/useVoiceSynthesis.ts`

- [ ] **Step 1: Create the Web Speech API wrapper hook**

```ts
// components/driver/hooks/useVoiceSynthesis.ts

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * Low-level wrapper around the Web Speech API (SpeechSynthesis).
 * Always uses Vietnamese voice. Interrupt semantics: each speak() cancels
 * any in-progress utterance before starting the new one.
 */
export function useVoiceSynthesis() {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  // Select the best Vietnamese voice from available voices
  const selectVietnameseVoice = useCallback(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) => v.lang.startsWith('vi'));
    if (viVoice) voiceRef.current = viVoice;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    // Voices may already be loaded
    selectVietnameseVoice();

    // On some browsers (Chrome), voices load asynchronously
    window.speechSynthesis.addEventListener('voiceschanged', selectVietnameseVoice);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', selectVietnameseVoice);
    };
  }, [selectVietnameseVoice]);

  const speak = useCallback((text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    // Interrupt: cancel any in-progress speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    utterance.rate = 1.0;
    if (voiceRef.current) {
      utterance.voice = voiceRef.current;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }, []);

  return { speak, isSpeaking };
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors related to `useVoiceSynthesis`

- [ ] **Step 3: Commit**

```bash
git add components/driver/hooks/useVoiceSynthesis.ts
git commit -m "feat(driver-voice): add Web Speech API wrapper hook for Vietnamese TTS"
```

---

### Task 3: Driver Voice Hook (`components/driver/hooks/useDriverVoice.ts`)

**Files:**
- Create: `components/driver/hooks/useDriverVoice.ts`

- [ ] **Step 1: Create the bridge hook**

```ts
// components/driver/hooks/useDriverVoice.ts

import { useCallback } from 'react';
import { useVoiceSynthesis } from './useVoiceSynthesis';
import { VOICE_TEMPLATES, type VoiceEvent, type VoiceParams } from '../../../utils/voiceTemplates';

/**
 * Bridge between voice templates and the speech synthesis engine.
 * Components call announceRideEvent(event, params) — this hook
 * resolves the template and speaks it.
 */
export function useDriverVoice() {
  const { speak } = useVoiceSynthesis();

  const announceRideEvent = useCallback(
    (event: VoiceEvent, params: VoiceParams = {}) => {
      const template = VOICE_TEMPLATES[event];
      if (!template) return;
      const text = template(params);
      speak(text);
    },
    [speak]
  );

  return { announceRideEvent };
}
```

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add components/driver/hooks/useDriverVoice.ts
git commit -m "feat(driver-voice): add useDriverVoice bridge hook"
```

---

### Task 4: Location Vietnamese Translation Map

Location names in the DB are English (e.g. "Main Lobby", "Beach"). Voice announcements need Vietnamese equivalents. Add a translation helper and keys.

**Files:**
- Create: `utils/locationTranslation.ts`

- [ ] **Step 1: Create location translation utility**

This is a simple lookup map specifically for voice announcements. It maps the English location names (as stored in the DB/`Location.name`) to Vietnamese equivalents. We keep this separate from the i18n system because these are data-level translations (DB values), not UI-level translations (keys in `lang.*.ts`).

```ts
// utils/locationTranslation.ts

/**
 * Maps English location names (from DB) to Vietnamese for voice announcements.
 * Fallback: returns the original English name if no Vietnamese translation exists.
 *
 * Add new entries as locations are added to the resort.
 */
const LOCATION_VI: Record<string, string> = {
  // Facilities
  'Main Lobby': 'Sảnh chính',
  'Reception': 'Lễ tân',
  'Parking Lot': 'Bãi đậu xe',
  'Main Gate': 'Cổng chính',
  // Beach & Pool
  'Beach': 'Bãi biển',
  'Beach Club': 'Câu lạc bộ bãi biển',
  'Pool': 'Hồ bơi',
  'Pool Bar': 'Quầy bar hồ bơi',
  'Kids Pool': 'Hồ bơi trẻ em',
  // Dining
  'Citron': 'Nhà hàng Citron',
  'La Maison 1888': 'Nhà hàng La Maison 1888',
  'HARNN Heritage Spa': 'Spa HARNN Heritage',
  // Activities
  'Gym': 'Phòng tập',
  'Tennis Court': 'Sân tennis',
  'Kids Club': 'Câu lạc bộ trẻ em',
  // Transport
  'Helipad': 'Bãi đỗ trực thăng',
};

export function translateLocationToVi(locationName: string): string {
  return LOCATION_VI[locationName] ?? locationName;
}
```

**Note:** The exact location names must match what's in the resort's `locations` DB table. The implementing engineer should query the DB (`SELECT DISTINCT name FROM locations`) and fill in any missing entries. The entries above are representative — update them to match the actual data.

- [ ] **Step 2: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 3: Commit**

```bash
git add utils/locationTranslation.ts
git commit -m "feat(driver-voice): add Vietnamese location name translation map"
```

---

### Task 5: Integrate into `useRideActions.ts`

Add voice announcements after successful ride actions: accept, pickup, complete, cancel, merged pickup, merged dropoff.

**Files:**
- Modify: `components/driver/hooks/useRideActions.ts`

**Context:** `useRideActions` is a hook that takes `setRides`, `setMyRideId`, `setShowChat`, `vehicleAssignment` as params and returns ride mutation functions. Each function uses `runRideAction()` with `onSuccess` callbacks.

The challenge: `useRideActions` doesn't currently have access to ride data (pickup, destination, roomNumber) inside most of its action functions — it only has the ride `id`. The ride data is available from the `rides` state in the parent. Two options:

1. Pass `rides` array as a new parameter to `useRideActions` — then look up ride by ID inside each action.
2. Accept `announceRideEvent` as a callback parameter and let the caller provide params.

**Approach:** Option 1 — add `rides: RideRequest[]` parameter. This is simpler and keeps voice logic contained.

- [ ] **Step 1: Add `rides` parameter and voice hook imports**

At the top of `useRideActions.ts`, add imports:

```ts
import { useDriverVoice } from './useDriverVoice';
import { translateLocationToVi } from '../../../utils/locationTranslation';
```

Change the function signature to add `rides` parameter. The current signature (line 27-32):

```ts
export const useRideActions = (
    setRides: React.Dispatch<React.SetStateAction<RideRequest[]>>,
    setMyRideId: React.Dispatch<React.SetStateAction<string | null>>,
    setShowChat: React.Dispatch<React.SetStateAction<boolean>>,
    vehicleAssignment: { vehicle_id?: string | number } | null
) => {
```

Change to:

```ts
export const useRideActions = (
    setRides: React.Dispatch<React.SetStateAction<RideRequest[]>>,
    setMyRideId: React.Dispatch<React.SetStateAction<string | null>>,
    setShowChat: React.Dispatch<React.SetStateAction<boolean>>,
    vehicleAssignment: { vehicle_id?: string | number } | null,
    rides: RideRequest[]
) => {
```

Inside the hook body, after the existing hook calls (line 33-41), add:

```ts
    const { announceRideEvent } = useDriverVoice();
```

- [ ] **Step 2: Add voice to `acceptRide`**

After the `.then(() => { toast.success(...) })` block (line 136-138), add voice announcement. The ride data is available from `rides` parameter:

```ts
        ).then(() => {
            toast.success(t('driver_toast_accept_success'));
            const ride = rides.find(r => r.id === id);
            if (ride) {
                announceRideEvent('RIDE_ACCEPTED', {
                    roomNumber: ride.roomNumber,
                    pickup: translateLocationToVi(ride.pickup),
                });
            }
```

- [ ] **Step 3: Add voice to `pickUpGuest`**

Add `onSuccess` to `pickUpGuest` (currently has none). Change lines 148-160:

```ts
    const pickUpGuest = (id: string) =>
        runRideAction({
            loadingKey: `pickup-${id}`,
            optimistic: (rides) =>
                rides.map((r) =>
                    r.id === id ? { ...r, status: BuggyStatus.ON_TRIP, pickedUpAt: Date.now() } : r
                ),
            rollback: (rides) =>
                rides.map((r) => (r.id === id ? { ...r, status: BuggyStatus.ARRIVING } : r)),
            operation: () => updateRideStatus(id, BuggyStatus.ON_TRIP),
            onSuccess: () => {
                const ride = rides.find(r => r.id === id);
                if (ride) {
                    announceRideEvent('GUEST_PICKED_UP', {
                        roomNumber: ride.roomNumber,
                        destination: translateLocationToVi(ride.destination),
                    });
                }
            },
            successToastKey: 'driver_toast_pickup_success',
            errorToastKey: 'driver_toast_pickup_failed',
        });
```

- [ ] **Step 4: Add voice to `completeRide`**

Add voice to the existing `onSuccess` callback (lines 162-172). Change to:

```ts
    const completeRide = (id: string) =>
        runRideAction({
            loadingKey: `complete-${id}`,
            operation: () => updateRideStatus(id, BuggyStatus.COMPLETED),
            onSuccess: () => {
                const ride = rides.find(r => r.id === id);
                if (ride) {
                    announceRideEvent('GUEST_DROPPED_OFF', {
                        roomNumber: ride.roomNumber,
                        destination: translateLocationToVi(ride.destination),
                    });
                }
                setShowChat(false);
                setMyRideId(null);
            },
            successToastKey: 'driver_toast_complete_success',
            errorToastKey: 'driver_toast_complete_failed',
        });
```

- [ ] **Step 5: Add voice to `cancelRide`**

Add voice to the existing `onSuccess` callback (lines 220-234). Change to:

```ts
    const cancelRide = (id: string) =>
        runRideAction({
            loadingKey: `cancel-${id}`,
            optimistic: (rides) =>
                rides.map((r) => (r.id === id ? { ...r, status: BuggyStatus.CANCELLED } : r)),
            rollback: (rides) =>
                rides.map((r) => (r.id === id ? { ...r, status: BuggyStatus.ASSIGNED } : r)),
            operation: () => cancelRideApi(id),
            onSuccess: () => {
                const ride = rides.find(r => r.id === id);
                if (ride) {
                    announceRideEvent('RIDE_CANCELLED', { roomNumber: ride.roomNumber });
                }
                setShowChat(false);
                setMyRideId(null);
            },
            successToastKey: 'driver_toast_cancel_success',
            errorToastKey: 'driver_toast_cancel_failed',
        });
```

- [ ] **Step 6: Add voice to `pickUpMergedGuest`**

Change lines 175-185:

```ts
    const pickUpMergedGuest = (rideId: string) =>
        runRideAction({
            loadingKey: `pickup-${rideId}`,
            optimistic: (rides) =>
                rides.map((r) => (r.id === rideId ? { ...r, status: BuggyStatus.ON_TRIP, pickedUpAt: Date.now() } : r)),
            rollback: (rides) =>
                rides.map((r) => (r.id === rideId ? { ...r, status: BuggyStatus.ARRIVING } : r)),
            operation: () => updateRideStatus(rideId, BuggyStatus.ON_TRIP),
            onSuccess: () => {
                const ride = rides.find(r => r.id === rideId);
                if (ride) {
                    announceRideEvent('MERGED_GUEST_PICKED_UP', { roomNumber: ride.roomNumber });
                }
            },
            successToastKey: 'driver_toast_merge_step_pick',
            errorToastKey: 'driver_toast_pickup_failed',
        });
```

- [ ] **Step 7: Add voice to `dropOffMergedGuest`**

Change lines 192-218. Add voice for individual dropoff, and for all-completed detection:

```ts
    const dropOffMergedGuest = (rideId: string, baseRideId: string) =>
        runRideAction({
            loadingKey: `dropoff-${rideId}`,
            optimistic: (rides) =>
                rides.map((r) => (r.id === rideId ? { ...r, status: BuggyStatus.COMPLETED } : r)),
            rollback: (rides) =>
                rides.map((r) => (r.id === rideId ? { ...r, status: BuggyStatus.ON_TRIP } : r)),
            operation: () => updateRideStatus(rideId, BuggyStatus.COMPLETED),
            onSuccess: () => {
                const ride = rides.find(r => r.id === rideId);
                if (ride) {
                    announceRideEvent('MERGED_GUEST_DROPPED_OFF', { roomNumber: ride.roomNumber });
                }

                setRides((current) => {
                    const groupIds = new Set([baseRideId, ...current.filter(r => r.mergedIntoId === baseRideId).map(r => r.id)]);
                    const allDone = [...groupIds].every(gid => {
                        const r = current.find(x => x.id === gid);
                        return !r || r.status === BuggyStatus.COMPLETED;
                    });
                    if (allDone) {
                        // Interrupt the per-guest dropoff announcement with all-completed
                        announceRideEvent('MERGED_ALL_COMPLETED', {});
                        setShowChat(false);
                        setMyRideId(null);
                    }
                    return current;
                });
            },
            successToastKey: 'driver_toast_merge_step_drop',
            errorToastKey: 'driver_toast_complete_failed',
        });
```

- [ ] **Step 8: Update all callers of `useRideActions` to pass `rides`**

Search for all usages of `useRideActions(` in the codebase and add the `rides` parameter. The primary caller is likely in the driver portal or a parent hook. Find it with:

```bash
grep -rn "useRideActions(" components/ --include="*.ts" --include="*.tsx"
```

Update each call site to pass `rides` as the 5th argument.

- [ ] **Step 9: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 10: Commit**

```bash
git add components/driver/hooks/useRideActions.ts
# Also add any caller files modified in Step 8
git commit -m "feat(driver-voice): integrate voice announcements into ride actions"
```

---

### Task 6: Integrate into `useRides.ts` — New Ride Request Announcements

Detect new ride requests during polling and announce them. Use a `Set<string>` ref to track already-announced ride IDs so we don't re-announce on every poll cycle.

**Files:**
- Modify: `components/driver/hooks/useRides.ts`

- [ ] **Step 1: Add imports and tracking ref**

At the top of `useRides.ts`, add imports after the existing ones (line 6):

```ts
import { useDriverVoice } from './useDriverVoice';
import { translateLocationToVi } from '../../../utils/locationTranslation';
```

Inside the `useRides` hook body, after the existing refs (around line 24), add:

```ts
    const { announceRideEvent } = useDriverVoice();
    const announcedRideIdsRef = useRef<Set<string>>(new Set());
```

- [ ] **Step 2: Add new ride detection in polling callback**

Inside `loadRidesWithRetry`, after `setRides(allRides)` (line 47), add new ride detection logic. A "new ride" is a ride in `SEARCHING` status that hasn't been announced yet:

```ts
            // Voice announce new ride requests
            const pendingRides = allRides.filter(
                (r) => r.status === BuggyStatus.SEARCHING && !announcedRideIdsRef.current.has(r.id)
            );
            if (pendingRides.length > 0) {
                // Announce the most recent one (interrupt semantics — only last one is heard)
                const newest = pendingRides[pendingRides.length - 1];
                announceRideEvent('NEW_RIDE_REQUEST', {
                    roomNumber: newest.roomNumber,
                    pickup: translateLocationToVi(newest.pickup),
                    destination: translateLocationToVi(newest.destination),
                });
                // Mark all as announced so we don't repeat
                for (const r of pendingRides) {
                    announcedRideIdsRef.current.add(r.id);
                }
            }

            // Cleanup: remove IDs no longer in the rides list to prevent unbounded growth
            const currentIds = new Set(allRides.map((r) => r.id));
            for (const id of announcedRideIdsRef.current) {
                if (!currentIds.has(id)) announcedRideIdsRef.current.delete(id);
            }
```

- [ ] **Step 3: Add voice for new chat message**

In the existing chat notification block (around line 93-96), after `playNotificationSound()`, add:

```ts
                                playNotificationSound();
                                announceRideEvent('NEW_CHAT_MESSAGE', {
                                    roomNumber: active.roomNumber,
                                });
```

- [ ] **Step 4: Add `announceRideEvent` to the `useCallback` dependency array**

The `loadRidesWithRetry` callback (line 42) has a dependency array (line 145). Add `announceRideEvent`:

```ts
    }, [currentDriverActualId, toast, t, playNotificationSound, announceRideEvent]);
```

- [ ] **Step 5: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 6: Commit**

```bash
git add components/driver/hooks/useRides.ts
git commit -m "feat(driver-voice): announce new ride requests and chat messages"
```

---

### Task 7: Integrate into `useDriverMerge.ts` — Merge Suggestion & Accept

**Files:**
- Modify: `components/driver/hooks/useDriverMerge.ts`

- [ ] **Step 1: Add imports**

After existing imports (line 11), add:

```ts
import { useDriverVoice } from '../hooks/useDriverVoice';
import { translateLocationToVi } from '../../../utils/locationTranslation';
```

Inside the hook body, after `const [isMerging, setIsMerging] = useState(false)` (line 72), add:

```ts
    const { announceRideEvent } = useDriverVoice();
```

- [ ] **Step 2: Announce merge suggestion when detected**

Add a `useEffect` that fires when `mergeSuggestion` changes from null to non-null. Place it after the `mergeSuggestion` useMemo (after line 103):

```ts
    // Track previous suggestion to avoid re-announcing the same pair
    const prevSuggestionKeyRef = useRef<string | null>(null);

    useEffect(() => {
        if (!mergeSuggestion) {
            prevSuggestionKeyRef.current = null;
            return;
        }
        const key = pairKeyOf(mergeSuggestion.ride1.id, mergeSuggestion.ride2.id);
        if (key === prevSuggestionKeyRef.current) return;
        prevSuggestionKeyRef.current = key;

        announceRideEvent('MERGE_SUGGESTION', {
            roomNumberA: mergeSuggestion.ride1.roomNumber,
            roomNumberB: mergeSuggestion.ride2.roomNumber,
            destination: translateLocationToVi(mergeSuggestion.optimalRoute.destination),
        });
    }, [mergeSuggestion, announceRideEvent]);
```

Add `useRef` to the imports from React (line 1):

```ts
import { useMemo, useState, useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
```

- [ ] **Step 3: Announce merge accepted**

Inside `acceptMerge`, after the success toast (around line 165-167), add:

```ts
            toast.success(msg);
            announceRideEvent('MERGE_ACCEPTED', {
                roomNumberA: ride1.roomNumber,
                roomNumberB: ride2.roomNumber,
            });
```

- [ ] **Step 4: Add `announceRideEvent` to the `acceptMerge` dependency array**

The `acceptMerge` useCallback has a dependency array (line 188). Add `announceRideEvent`:

```ts
    }, [mergeSuggestion, isMerging, setRides, setMyRideId, currentDriverActualId, toast, t, announceRideEvent]);
```

- [ ] **Step 5: Verify TypeScript compiles**

Run: `npx tsc --noEmit`
Expected: No errors

- [ ] **Step 6: Commit**

```bash
git add components/driver/hooks/useDriverMerge.ts
git commit -m "feat(driver-voice): announce merge suggestions and acceptances"
```

---

### Task 8: Manual Testing

**Files:** None (testing only)

- [ ] **Step 1: Start dev server**

```bash
npm run dev
```

- [ ] **Step 2: Open driver portal in Chrome**

Navigate to the driver login page. Log in as a test driver.

- [ ] **Step 3: Test single ride flow**

1. Create a ride request from the guest portal (another tab/browser)
2. Verify voice announces: *"Có khách phòng [X] muốn đi từ [pickup] đến [destination]"*
3. Accept the ride → verify voice: *"Bạn đã nhận chuyến..."*
4. Click pickup → verify voice: *"Đã đón khách..."*
5. Click complete → verify voice: *"Đã trả khách..."*

- [ ] **Step 4: Test merged ride flow**

1. Create 2 compatible ride requests
2. Verify merge suggestion voice announcement
3. Accept merge → verify voice
4. Pick up each guest → verify voice per guest
5. Drop off each guest → verify voice per guest
6. After last dropoff → verify *"Đã hoàn thành tất cả chuyến ghép"*

- [ ] **Step 5: Test cancel**

1. Create a ride, accept it
2. Cancel → verify voice: *"Chuyến phòng [X] đã bị hủy"*

- [ ] **Step 6: Test interrupt behavior**

1. Have 2 ride requests arrive in quick succession
2. Verify the second announcement interrupts the first

- [ ] **Step 7: Test chat message**

1. While driver has active ride, send a chat message from guest portal
2. Verify voice: *"Có tin nhắn mới từ khách phòng [X]"*

- [ ] **Step 8: Commit any fixes discovered during testing**

```bash
git add -A
git commit -m "fix(driver-voice): address issues found during manual testing"
```
