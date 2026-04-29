# Driver Merge Trip — Bug Fixes & UX Improvements

**Date:** 2026-04-17
**Status:** Approved
**Scope:** Merge 2 chuyến, driver-initiated. Không mở rộng 3+ chuyến.
**Constraint:** Production live — mọi thay đổi phải backward-compatible, không break flow hiện tại.

---

## 1. Critical Bug Fixes

### 1.1 `isPick = next % 2 === 1` — Sai action type detection

**File:** `components/driver/hooks/useRideActions.ts:164`
**Vấn đề:** Giả định PICKUP/DROPOFF luôn xen kẽ. Thực tế `buildSegmentActions` tạo sequence bất kỳ: `[PICKUP, PICKUP, DROPOFF, DROPOFF]`, `[PICKUP, DROPOFF, PICKUP, DROPOFF]`, etc. Toast hiện sai loại action.

**Fix:**
- Thay đổi signature `advanceMergedProgress(id, currentProgress)` → `advanceMergedProgress(id, currentProgress, actionType: 'PICKUP' | 'DROPOFF')`
- `CurrentJobCardMerged.tsx` truyền `currentAction.type` khi gọi `onAdvanceStep`
- `useRideActions` dùng `actionType` thật thay vì modulo

**Backward-compat:** Không ảnh hưởng DB hay API. Chỉ thay đổi UI logic client-side.

### 1.2 `canCombineRides` không chặn TBD destination

**File:** `services/mergeRideService.ts:14-25`
**Vấn đề:** Ride với `destination = 'TBD'` pass eligibility → vào TSP với coords null → fallback chain sai.

**Fix:**
- Thêm guard: `ride1.destination !== 'TBD' && ride2.destination !== 'TBD'`
- Thêm guard: `ride1.pickup !== ride1.destination && ride2.pickup !== ride2.destination`

**Backward-compat:** Chỉ tăng filter điều kiện, không bỏ case đang work.

### 1.3 Permutation sai khi `allPoints.length < 4`

**File:** `services/mergeRideService.ts:150-191`
**Vấn đề:** `Set` dedup xuống < 4 điểm khi pickup/destination trùng → constraint luôn pass → route thiếu.

**Fix:**
- Guard `if (allPoints.length < 4)` → fallback time-ordered chain (cùng pattern như missing-coords fallback)
- Hoặc: nếu `canCombineRides` đã chặn `pickup === destination`, case này chỉ xảy ra khi 2 rides share 1 điểm → xử lý explicit thay vì dựa TSP

**Backward-compat:** Thêm guard trước permutation, không thay đổi happy path.

### 1.4 Route `POST /rides/merge-accept` thiếu role guard

**File:** `api/_routes/rideLockRoutes.ts:15`
**Vấn đề:** Guest authenticated có thể gọi endpoint.

**Fix:**
- Thêm middleware `requireRole(['DRIVER', 'RECEPTION', 'ADMIN', 'SUPERVISOR'])` ở route level
- Controller đã có check `caller.role === 'DRIVER'` cho driver-specific logic → giữ nguyên

**Backward-compat:** Chỉ thêm auth layer, driver/staff flow không đổi.

---

## 2. Medium Bug Fixes

### 2.1 Thiếu optimistic update cho `advanceMergedProgress`

**File:** `components/driver/hooks/useRideActions.ts:162-175`
**Vấn đề:** Driver bấm nút → chờ API round-trip (200-500ms trên resort wifi) → UI mới update.

**Fix:**
```typescript
optimistic: (rides) =>
    rides.map((r) => r.id === id ? { ...r, mergedProgress: next } : r),
```

**Backward-compat:** Optimistic update + rollback on error. Không thay đổi server logic.

### 2.2 Segment progress indicator dùng `segmentIdx` thay vì action-based

**File:** `components/driver/CurrentJobCardMerged.tsx:118-157`
**Vấn đề:** Một segment có thể chứa 2 actions (PICKUP + DROPOFF). Done/current/future indicator có thể lệch.

**Fix:**
- Derive "segment done" = tất cả actions thuộc segment đó đã complete (dựa trên `progress` so với action indices)
- Segment "current" = chứa action hiện tại

### 2.3 `console.log` production leak

**File:** `services/dataService.ts` (lines ~3065-3073)
**Fix:** Wrap `if (process.env.NODE_ENV !== 'production')` hoặc xóa.

### 2.4 Comment sai `mergedProgress`

**File:** `types.ts:170`
**Fix:** Sửa comment: "index into flat action list from buildSegmentActions(). Do NOT assume even=pickup, odd=dropoff."

---

## 3. UX Enhancement: Guest thấy merged ride detail

### 3.1 Guest UI hiện multi-stop route + room number

**Khi:** `ride.isMerged === true` và `ride.segments` có data
**Hiển thị:**
- Route multi-stop tương tự driver view nhưng read-only (không có action button)
- Room number: "Pickup #101 at Lobby → Pickup #205 at Pool → Drop #205 at Spa → Drop #101 at Beach"
- Highlight step hiện tại dựa trên `mergedProgress`
- Per-guest destination dùng `getMergedGuestDropLocation(ride, myRoom)`
- Khi guest đã được trả → hiện "Arrived at [location]" thay vì route

**Mobile UX:**
- Route timeline vertical, compact (không scroll ngang)
- Step hiện tại có visual emphasis (màu + icon pulse nhẹ)
- Các step đã xong: mờ + checkmark
- Các step chưa đến: outlined, không fill
- Font size tối thiểu 14px cho readability trên nắng

### 3.2 Thông báo khi ride bị merge

- Khi status chuyển từ SEARCHING → ARRIVING và `isMerged = true`: hiện banner/toast
- Nội dung: "Your ride is shared with another guest. See route details below."
- Đa ngôn ngữ (7 languages đã có trong LanguageContext)

---

## 4. UX Enhancement: Chat riêng từng guest trong merged ride

### 4.1 Driver side

**Khi:** Driver đang chạy merged ride (`ride.isMerged && segments.length > 0`)
**UI:**
- Thay 1 chat button bằng 2 chat buttons/tabs (1 per guest room)
- Mỗi button hiện room number: "Chat #101", "Chat #205"
- Position: floating ở góc, không che action button chính
- Mỗi chat thread dùng room number làm key → mở `ServiceChat` component hiện tại với `roomNumber` tương ứng

**Mobile UX:**
- 2 FAB (Floating Action Button) nhỏ xếp dọc, góc phải
- Hoặc: 1 FAB mở bottom sheet chọn guest → mở chat
- Unread badge riêng cho mỗi guest

### 4.2 Guest side

- Không thay đổi — guest vẫn chat bình thường qua `ServiceChat` với room number của mình
- Driver gửi message đến đúng room → guest nhận bình thường

### 4.3 Backend

- Không cần thay đổi — chat đã dùng room number routing, mỗi room là 1 thread riêng
- Chỉ cần parse `roomNumber` merged format ("101+205") thành array ở client

---

## 5. Mobile UX Optimization (Cross-cutting)

### 5.1 MergeSuggestionCard

- Route path display: nếu > 2 stops, dùng 2 dòng thay vì `line-clamp-1`
- Thêm estimated distance/time saving nếu data available (optional, low priority)
- Touch target ≥ 48px cho cả Accept và Reject button (đã đạt: min-h 56px)

### 5.2 CurrentJobCardMerged

- Map capped 35vh — giữ nguyên, đã tối ưu cho phone ngắn
- Action button fixed ở bottom — giữ nguyên, trong thumb zone
- Haptic feedback — đã có, giữ nguyên
- Thêm: swipe-to-advance (optional, xem xét sau nếu driver feedback cần)

### 5.3 General mobile

- Tất cả interactive elements: `touch-manipulation` (đã có) + `active:scale-95` (đã có)
- Focus-visible rings cho accessibility (đã có)
- Safe area insets cho notch phones (đã có ở action footer)
- Colorblind-friendly: dùng shape + text thay vì chỉ màu (đã có: outlined vs filled circles)

---

## 6. Testing Strategy

**Vì production live — testing phải cover:**

### Unit tests
- `canCombineRides`: TBD destination, pickup === destination, guestCount edge cases (0, negative, NaN), exact capacity match
- `calculateOptimalMergeRoute`: same route, chain trip, allPoints < 4, missing coords
- `buildSegmentActions`: various segment configs → verify action sequence
- `advanceMergedProgress`: verify actionType pass-through, optimistic/rollback

### Integration tests
- `mergeAcceptAtomic`: race condition (2 drivers cùng pair), status changed mid-merge, same ID
- `completeMergedRide`: base + satellite completion, partial satellite failure

### Manual QA checklist
- [ ] Merge 2 rides cùng pickup + cùng destination
- [ ] Merge 2 rides cùng pickup + khác destination
- [ ] Merge 2 rides khác pickup + cùng destination
- [ ] Merge 2 rides hoàn toàn khác route nhưng gần nhau
- [ ] Chain trip: ride1.dest = ride2.pickup
- [ ] Ride có destination TBD → không hiện merge suggestion
- [ ] Guest count = max capacity → merge suggestion hiện
- [ ] Guest count > max capacity → không hiện
- [ ] Driver A reject → suggestion biến mất, driver B vẫn thấy
- [ ] 2 drivers accept cùng pair → chỉ 1 thành công, 1 nhận error + refresh
- [ ] Guest phòng 101 thấy route detail + room 205
- [ ] Guest phòng 205 thấy route detail + room 101
- [ ] Driver chat riêng guest 101 → guest 101 nhận, 205 không nhận
- [ ] Driver chat riêng guest 205 → guest 205 nhận, 101 không nhận
- [ ] Complete merged ride → cả 2 guest thấy COMPLETED
- [ ] Toàn bộ flow trên mobile (iPhone SE, Android mid-range)

---

## 7. Không thay đổi

- `sessionStorage` cho dismiss mechanism
- Chỉ merge 2 chuyến
- Driver-initiated
- Atomic merge transaction (backend) — đã tốt
- Deadlock prevention (ORDER BY id FOR UPDATE) — đã tốt
