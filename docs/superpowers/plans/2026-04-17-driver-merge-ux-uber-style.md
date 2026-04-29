# Driver Merged Trip UX — Uber/Grab Style Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the segment-based merged trip UI with an Uber/Grab-style vertical timeline showing individual stops, on-board status, and specific action buttons.

**Architecture:** Pure frontend changes to 2 components (`CurrentJobCardMerged.tsx`, `MergeSuggestionCard.tsx`) + translation keys. No logic/hook/backend changes — `buildSegmentActions` already provides the exact data model needed.

**Tech Stack:** React 19, TypeScript, Tailwind CSS, lucide-react icons

---

## File Map

| File | Action | Responsibility |
|------|--------|----------------|
| `components/driver/CurrentJobCardMerged.tsx` | Rewrite JSX | Vertical timeline + on-board indicator + specific action button |
| `components/driver/MergeSuggestionCard.tsx` | Modify route section | Mini vertical timeline preview replacing text route |
| `config/translations/lang.en.ts` | Modify | New translation keys |
| `config/translations/lang.vi.ts` | Modify | New translation keys |
| `config/translations/lang.fr.ts` | Modify | New translation keys |
| `config/translations/lang.ja.ts` | Modify | New translation keys |
| `config/translations/lang.ko.ts` | Modify | New translation keys |
| `config/translations/lang.ru.ts` | Modify | New translation keys |
| `config/translations/lang.zh.ts` | Modify | New translation keys |

---

## Task 1: Add translation keys

**Files:**
- Modify: `config/translations/lang.en.ts`
- Modify: `config/translations/lang.vi.ts`
- Modify: `config/translations/lang.fr.ts`
- Modify: `config/translations/lang.ja.ts`
- Modify: `config/translations/lang.ko.ts`
- Modify: `config/translations/lang.ru.ts`
- Modify: `config/translations/lang.zh.ts`

- [ ] **Step 1: Add keys to English**

In `config/translations/lang.en.ts`, find the area near `driver_picked_up` (around line 298) and add after it:

```typescript
  'driver_pickup_label': 'PICK UP',
  'driver_dropoff_label': 'DROP OFF',
  'driver_onboard': 'On board',
  'driver_onboard_empty': 'no passengers',
  'driver_at_location': 'at {location}',
  'driver_guest_count': '{count} guests',
  'driver_guest_count_one': '1 guest',
  'driver_complete_trip': 'Complete Trip',
```

- [ ] **Step 2: Add keys to Vietnamese**

In `config/translations/lang.vi.ts`, find the area near `driver_picked_up` (around line 297) and add after it:

```typescript
  'driver_pickup_label': 'ĐÓN KHÁCH',
  'driver_dropoff_label': 'TRẢ KHÁCH',
  'driver_onboard': 'Trên xe',
  'driver_onboard_empty': 'chưa có khách',
  'driver_at_location': 'tại {location}',
  'driver_guest_count': '{count} người',
  'driver_guest_count_one': '1 người',
  'driver_complete_trip': 'Hoàn thành chuyến',
```

- [ ] **Step 3: Add keys to remaining 5 languages**

Add the same keys to French, Japanese, Korean, Russian, Chinese files. Use appropriate translations:

**French (lang.fr.ts):**
```typescript
  'driver_pickup_label': 'PRISE EN CHARGE',
  'driver_dropoff_label': 'DÉPOSE',
  'driver_onboard': 'À bord',
  'driver_onboard_empty': 'pas de passagers',
  'driver_at_location': 'à {location}',
  'driver_guest_count': '{count} personnes',
  'driver_guest_count_one': '1 personne',
  'driver_complete_trip': 'Terminer le trajet',
```

**Japanese (lang.ja.ts):**
```typescript
  'driver_pickup_label': 'お迎え',
  'driver_dropoff_label': 'お送り',
  'driver_onboard': '乗車中',
  'driver_onboard_empty': '乗客なし',
  'driver_at_location': '{location}にて',
  'driver_guest_count': '{count}名',
  'driver_guest_count_one': '1名',
  'driver_complete_trip': '完了',
```

**Korean (lang.ko.ts):**
```typescript
  'driver_pickup_label': '탑승',
  'driver_dropoff_label': '하차',
  'driver_onboard': '탑승 중',
  'driver_onboard_empty': '승객 없음',
  'driver_at_location': '{location}에서',
  'driver_guest_count': '{count}명',
  'driver_guest_count_one': '1명',
  'driver_complete_trip': '운행 완료',
```

**Russian (lang.ru.ts):**
```typescript
  'driver_pickup_label': 'ПОСАДКА',
  'driver_dropoff_label': 'ВЫСАДКА',
  'driver_onboard': 'В машине',
  'driver_onboard_empty': 'нет пассажиров',
  'driver_at_location': 'в {location}',
  'driver_guest_count': '{count} чел.',
  'driver_guest_count_one': '1 чел.',
  'driver_complete_trip': 'Завершить поездку',
```

**Chinese (lang.zh.ts):**
```typescript
  'driver_pickup_label': '接客',
  'driver_dropoff_label': '送客',
  'driver_onboard': '车上',
  'driver_onboard_empty': '无乘客',
  'driver_at_location': '在{location}',
  'driver_guest_count': '{count}人',
  'driver_guest_count_one': '1人',
  'driver_complete_trip': '完成行程',
```

- [ ] **Step 4: Commit**

```bash
git add config/translations/
git commit -m "feat: add translation keys for Uber/Grab style merged trip UI

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 2: Rewrite CurrentJobCardMerged with vertical timeline

**Files:**
- Modify: `components/driver/CurrentJobCardMerged.tsx`

This is a JSX-only rewrite. All hooks and logic at the top of the component stay the same — we only change the rendered output.

- [ ] **Step 1: Add on-board computation after existing hooks**

In `components/driver/CurrentJobCardMerged.tsx`, after the `segmentDoneMap` useMemo (line 52), add:

```typescript
    // Compute who is currently on the buggy based on completed actions
    const onBoardGuests = useMemo(() => {
        const guests: Array<{ roomNumber: string; count: number }> = [];
        for (let i = 0; i < progress; i++) {
            const action = actions[i];
            if (!action) continue;
            if (action.type === 'PICKUP') {
                for (const g of action.guests) {
                    if (!guests.some(ob => ob.roomNumber === g.roomNumber)) {
                        guests.push({ roomNumber: g.roomNumber, count: g.count });
                    }
                }
            } else if (action.type === 'DROPOFF') {
                for (const g of action.guests) {
                    const idx = guests.findIndex(ob => ob.roomNumber === g.roomNumber);
                    if (idx >= 0) guests.splice(idx, 1);
                }
            }
        }
        return guests;
    }, [actions, progress]);
```

- [ ] **Step 2: Replace the entire JSX return block**

Replace everything from `return (` (line 93) to the closing `);` (line 216) with:

```tsx
    return (
        <>
            <div className="bg-slate-50 border-b md:border-2 border-slate-200 md:rounded-xl md:shadow-sm md:m-3 animate-in fade-in duration-500 flex flex-col pb-[96px]">
                <div className="p-3 flex-1 flex flex-col">
                    <div className="space-y-3 flex-1">
                        {/* Map — compact 25vh */}
                        <div className="max-h-[25vh] overflow-hidden rounded-2xl">
                            <DriverNavigationMap
                                driverLocation={driverLocation}
                                pickupLocation={currentTargetCoords}
                                pickupName={currentTargetName}
                                status={isPickStep ? 'ASSIGNED' : 'ON_TRIP'}
                            />
                        </div>

                        {/* Vertical timeline — stop by stop */}
                        <div className="bg-white rounded-2xl border border-slate-200 px-3 py-3">
                            {actions.map((action, idx) => {
                                const isDone = progress > idx;
                                const isCurrent = progress === idx;
                                const isFuture = progress < idx;
                                const isPickup = action.type === 'PICKUP';
                                const isLast = idx === actions.length - 1;
                                const guestRooms = action.guests.map(g => `#${g.roomNumber}`).join(', ');
                                const guestTotal = action.guests.reduce((sum, g) => sum + g.count, 0);
                                const guestCountText = guestTotal === 1
                                    ? t('driver_guest_count_one')
                                    : t('driver_guest_count').replace('{count}', String(guestTotal));

                                return (
                                    <div key={idx} className="flex gap-2" style={{ opacity: isFuture ? 0.5 : 1 }}>
                                        {/* Left: circle + vertical line */}
                                        <div className="flex flex-col items-center w-6 flex-shrink-0">
                                            {isDone ? (
                                                <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                                                    <CheckCircle2 size={14} className="text-white" />
                                                </div>
                                            ) : isCurrent ? (
                                                <div className={`w-5 h-5 ${isPickup ? 'bg-blue-500' : 'bg-emerald-500'} rounded-full flex items-center justify-center flex-shrink-0`}>
                                                    <span className="text-white text-[10px] font-black">{idx + 1}</span>
                                                </div>
                                            ) : (
                                                <div className="w-5 h-5 border-2 border-slate-300 rounded-full flex items-center justify-center flex-shrink-0 bg-white">
                                                    <span className="text-slate-400 text-[10px] font-black">{idx + 1}</span>
                                                </div>
                                            )}
                                            {!isLast && (
                                                <div className={`w-0.5 flex-1 my-1 ${isDone ? 'bg-emerald-300' : isCurrent ? (isPickup ? 'bg-blue-300' : 'bg-emerald-300') : 'bg-slate-200'}`} />
                                            )}
                                        </div>

                                        {/* Right: stop details */}
                                        <div className={`flex-1 ${isLast ? '' : 'pb-3'} min-w-0`}>
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className={`text-[10px] font-extrabold uppercase tracking-wide ${
                                                    isDone ? 'text-emerald-600' : isPickup ? 'text-blue-600' : 'text-emerald-600'
                                                }`}>
                                                    {isPickup ? t('driver_pickup_label') : t('driver_dropoff_label')}
                                                </span>
                                                {action.guests.map(g => (
                                                    <span key={g.roomNumber} className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                                                        isCurrent
                                                            ? (isPickup ? 'bg-blue-100 text-blue-700' : 'bg-emerald-100 text-emerald-700')
                                                            : isDone
                                                                ? 'bg-emerald-50 text-emerald-600'
                                                                : 'bg-slate-100 text-slate-500'
                                                    }`}>
                                                        #{g.roomNumber}
                                                    </span>
                                                ))}
                                                <span className="text-[10px] text-slate-400">({guestCountText})</span>
                                            </div>
                                            <div className={`font-extrabold mt-0.5 leading-tight ${
                                                isCurrent ? 'text-[15px] text-gray-900' : isDone ? 'text-[13px] text-slate-400 line-through decoration-slate-300' : 'text-[13px] text-slate-600'
                                            }`}>
                                                {action.location}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* On-board indicator */}
                        <div className="flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-xl">
                            <Truck size={14} className="text-emerald-600 flex-shrink-0" />
                            <span className="text-[12px] font-bold text-emerald-700">
                                {t('driver_onboard')}:{' '}
                                {onBoardGuests.length > 0
                                    ? onBoardGuests.map(g => `#${g.roomNumber} (${g.count})`).join(', ')
                                    : t('driver_onboard_empty')}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Fixed action footer */}
            <div
                className="fixed left-0 right-0 z-40 px-3 pt-3 pb-3 bg-gradient-to-t from-slate-50 via-slate-50/95 to-transparent pointer-events-none"
                style={{ bottom: 'calc(4rem + env(safe-area-inset-bottom, 0px))' }}
            >
                <button
                    onClick={handleAction}
                    disabled={isLoadingStep || isCompleting}
                    className={`${isPickStep
                        ? 'bg-gradient-to-r from-blue-500 to-blue-600 shadow-blue-500/20'
                        : isLastStep
                            ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 shadow-emerald-500/20'
                            : 'bg-gradient-to-r from-teal-500 to-emerald-600 shadow-emerald-500/20'
                    } pointer-events-auto w-full text-white px-5 py-3 rounded-2xl font-extrabold disabled:opacity-50 disabled:cursor-not-allowed shadow-lg min-h-[56px] flex items-center justify-center gap-3 touch-manipulation active:scale-95 transition-all focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2`}
                >
                    {isLoadingStep || isCompleting ? (
                        <Loader2 size={22} className="animate-spin" />
                    ) : (
                        <>
                            {isPickStep ? <UserCheck size={22} /> : <MapPinIcon size={22} />}
                            <div className="flex flex-col items-start min-w-0 leading-tight">
                                <span className="font-extrabold text-base">
                                    {isLastStep && !isPickStep
                                        ? t('driver_complete_trip')
                                        : isPickStep
                                            ? `${t('driver_picked_up')} ${guestLabel}`
                                            : `${t('driver_drop_off')} ${guestLabel}`}
                                </span>
                                {currentAction && (
                                    <span className="text-xs font-semibold opacity-85 truncate max-w-[220px]">
                                        {t('driver_at_location').replace('{location}', currentAction.location)}
                                        {' · '}
                                        {currentAction.guests.reduce((s, g) => s + g.count, 0) === 1
                                            ? t('driver_guest_count_one')
                                            : t('driver_guest_count').replace('{count}', String(currentAction.guests.reduce((s, g) => s + g.count, 0)))}
                                    </span>
                                )}
                            </div>
                        </>
                    )}
                </button>
            </div>
        </>
    );
```

- [ ] **Step 3: Remove unused variables**

After replacing JSX, these variables from the old render are no longer needed. Remove:
- `currentSegmentIdx` (line 58) — was used for old segment indicators
- `actionButtonClass` (lines 68-72) — replaced by inline classes

Keep all other variables — they're still used.

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1 | grep CurrentJobCardMerged | head -5`
Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add components/driver/CurrentJobCardMerged.tsx
git commit -m "feat: replace segment-based merged trip UI with Uber/Grab vertical timeline

Vertical stop-by-stop timeline with clear PICKUP/DROPOFF labels, room
badges, on-board indicator, and specific action button text. Map reduced
to 25vh for better mobile thumb-zone ergonomics.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 3: Update MergeSuggestionCard with mini timeline preview

**Files:**
- Modify: `components/driver/MergeSuggestionCard.tsx`

- [ ] **Step 1: Add import for buildSegmentActions**

At the top of `components/driver/MergeSuggestionCard.tsx`, add import after line 3:

```typescript
import { buildSegmentActions } from '../../utils/mergedRideProgress';
```

Add `useMemo` to the React import (line 1):

```typescript
import React, { useMemo } from 'react';
```

- [ ] **Step 2: Replace the route display section**

Inside the component, after `const guestWord = ...` (line 28), add:

```typescript
    const stops = useMemo(() => buildSegmentActions(optimalRoute.segments), [optimalRoute.segments]);
```

Then replace the route display div (lines 51-54, the `routePathDisplay` section):

```tsx
// OLD:
            <div className="flex items-center gap-1.5 text-emerald-700 text-sm font-semibold mb-3 bg-white/60 rounded-md px-2 py-1.5 border border-emerald-100">
                <ArrowRight className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="line-clamp-1">{routePathDisplay}</span>
            </div>

// NEW:
            <div className="mb-3 bg-white/60 rounded-lg px-2.5 py-2 border border-amber-100">
                {stops.map((stop, idx) => {
                    const isPickup = stop.type === 'PICKUP';
                    const isLast = idx === stops.length - 1;
                    const rooms = stop.guests.map(g => `#${g.roomNumber}`).join(', ');
                    return (
                        <div key={idx} className="flex gap-2">
                            <div className="flex flex-col items-center w-4 flex-shrink-0">
                                <div className={`w-3 h-3 rounded-full flex-shrink-0 ${isPickup ? 'bg-blue-400' : 'bg-emerald-400'}`} />
                                {!isLast && <div className="w-0.5 flex-1 bg-slate-200 my-0.5" />}
                            </div>
                            <div className={`flex-1 ${isLast ? '' : 'pb-1.5'} min-w-0`}>
                                <span className="text-[11px] font-semibold text-slate-700 line-clamp-1">
                                    <span className={`font-bold ${isPickup ? 'text-blue-600' : 'text-emerald-600'}`}>
                                        {isPickup ? t('driver_pickup_label') : t('driver_dropoff_label')}
                                    </span>
                                    {' '}{rooms} · {stop.location}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
```

- [ ] **Step 3: Remove unused variable `routePathDisplay`**

Remove line 27: `const routePathDisplay = optimalRoute.routePath.join(' → ');`

Also remove the `ArrowRight` import from line 2 if no longer used elsewhere in the file. Check: `ArrowRight` is only used in the route display section which we replaced. Remove it from the import:

```typescript
// OLD:
import { Users, ArrowRight, Loader2, Check, X } from 'lucide-react';
// NEW:
import { Users, Loader2, Check, X } from 'lucide-react';
```

- [ ] **Step 4: Verify TypeScript compiles**

Run: `npx tsc --noEmit 2>&1 | grep MergeSuggestionCard | head -5`
Expected: No errors.

- [ ] **Step 5: Commit**

```bash
git add components/driver/MergeSuggestionCard.tsx
git commit -m "feat: replace text route display with mini vertical timeline in merge suggestion

Driver now sees a visual stop-by-stop preview (PICKUP/DROPOFF with
room numbers and locations) before accepting a merge suggestion.

Co-Authored-By: Claude Opus 4.6 (1M context) <noreply@anthropic.com>"
```

---

## Task 4: Final verification

- [ ] **Step 1: Run TypeScript check**

Run: `npx tsc --noEmit 2>&1 | grep -E "(CurrentJobCardMerged|MergeSuggestionCard)" | head -10`
Expected: No errors.

- [ ] **Step 2: Run tests**

Run: `npx vitest run services/mergeRideService.test.ts utils/mergedRideProgress.test.ts`
Expected: All 27 tests pass (no logic changes, just UI).

- [ ] **Step 3: Visual QA checklist**

- [ ] Merge suggestion card shows mini timeline (not text route)
- [ ] After accepting merge, CurrentJobCardMerged shows vertical timeline
- [ ] Map is compact (~25vh)
- [ ] Current stop is highlighted blue (pickup) or emerald (dropoff)
- [ ] Done stops have green checkmark + strikethrough
- [ ] Future stops are gray + muted
- [ ] On-board indicator shows "chưa có khách" initially
- [ ] After picking up #101, on-board shows "#101 (2)"
- [ ] After picking up #205, on-board shows "#101 (2), #205 (1)"
- [ ] After dropping off #205, on-board shows "#101 (2)"
- [ ] Action button shows specific text: "Đã đón #101 · tại Vsense Cafe · 2 người"
- [ ] Last step button shows "Hoàn thành chuyến"
- [ ] Test on mobile viewport (375px width)
