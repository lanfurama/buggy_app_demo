# Merged Ride — Manual Per-Ride Control

**Date:** 2026-04-17
**Status:** Approved

## Problem

Hệ thống merge hiện tại dùng `mergedProgress` (con số tuần tự) + route optimization để tính toán thứ tự đón/trả tự động. Quá phức tạp, driver phải bấm theo thứ tự hệ thống quyết định.

## Solution

Bỏ logic tính toán progress. Hiển thị 2 chuyến riêng biệt, mỗi chuyến có nút Đón / Trả. Driver tự do chọn đón/trả ai trước.

## Approach: Per-Ride Independent Status

Mỗi ride trong merge group giữ status riêng (`ARRIVING → ON_TRIP → COMPLETED`), thay vì dùng `mergedProgress` chung trên base ride.

## Driver UI

`CurrentJobCardMerged.tsx` — rewrite hoàn toàn:

- Hiển thị **2 ride item** riêng biệt (base ride + satellite ride)
- Mỗi item hiện: room number, pickup → destination, guest count
- Mỗi item có flow nút:
  - Ban đầu: nút **Đón** (blue)
  - Sau đón: nút **Trả** (green), hiện badge "Đã đón"
  - Sau trả: hiện checkmark "Hoàn thành", không còn nút
- Map vẫn hiện vị trí driver + các điểm đón/trả
- Khi **cả 2 ride đều COMPLETED** → trip tự động hoàn thành, driver quay về màn hình chờ

## Data Model Changes

### Bỏ sử dụng
- `mergedProgress` field — không dùng nữa (giữ column trong DB để backward compat, không cần migration)
- `buildSegmentActions()` — không dùng cho driver UI

### Giữ nguyên
- `isMerged` — đánh dấu ride thuộc merge group
- `mergedIntoId` — link satellite ride → base ride
- `segments` — dùng cho map hiển thị các điểm

### Thay đổi logic
- Satellite ride (`mergedIntoId != null`) được phép update status trực tiếp (hiện tại bị block)
- Backend: khi update status 1 ride trong merge group, check nếu tất cả rides trong group đều COMPLETED → auto-complete group

## Backend Changes

### `rideUpdateFieldBuilder.ts`
- Cho phép ride có `mergedIntoId` chuyển status: `ARRIVING → ON_TRIP`, `ON_TRIP → COMPLETED`

### `rideRequestModel.ts` / controller
- Khi ride trong merge group chuyển COMPLETED: query rides cùng group, nếu tất cả COMPLETED → không cần thêm action (mỗi ride đã tự complete)

## Frontend Changes

### `CurrentJobCardMerged.tsx` — Rewrite
- Bỏ timeline progress, bỏ single action button
- Render 2 ride cards với independent Đón/Trả buttons
- Fetch satellite rides từ rides list (filter by `mergedIntoId === ride.id`)
- Auto-detect completion: khi cả base + satellite đều COMPLETED → gọi cleanup (clear myRideId, close chat)

### `useRideActions.ts`
- Bỏ `advanceMergedProgress()`
- Đơn giản hóa `completeMergedRide()` — không cần nữa vì mỗi ride tự complete qua `completeRide()`
- Thêm `pickUpMergedGuest(rideId)` — gọi updateRideStatus(id, ON_TRIP) cho ride cụ thể
- Thêm `dropOffMergedGuest(rideId)` — gọi updateRideStatus(id, COMPLETED), sau đó check nếu cả group done → cleanup

### `useDriverMerge.ts`
- Bỏ `calculateOptimalMergeRoute()` call (hoặc đơn giản hóa — chỉ cần merge 2 rides, không cần optimize route order)
- Merge accept vẫn giữ atomic transaction, nhưng không set `mergedProgress`

### `mergedRideProgress.ts`
- `buildSegmentActions()` — không còn dùng cho driver UI
- `isMergedGuestDroppedOff()` — cập nhật logic: check ride status === COMPLETED thay vì dùng mergedProgress
- `getMergedGuestDropLocation()` — giữ nguyên (dùng segments)

### `useRides.ts`
- Hiện tại skip satellite rides (mergedIntoId set) — cần **giữ satellite rides** trong list để driver thấy cả 2 chuyến
- Hoặc: fetch satellite rides riêng khi detect merged ride

## Guest UI

Không thay đổi đáng kể. Mỗi guest poll status ride của mình:
- Ride status `ARRIVING` → "Đang đến đón"
- Ride status `ON_TRIP` → "Đang trên xe"  
- Ride status `COMPLETED` → "Đã đến nơi"

Vì mỗi ride giờ có status riêng, guest tự động thấy đúng trạng thái.

## Files Affected

| File | Action |
|------|--------|
| `components/driver/CurrentJobCardMerged.tsx` | Rewrite |
| `components/driver/hooks/useRideActions.ts` | Modify — bỏ advanceMergedProgress, thêm per-ride actions |
| `components/driver/hooks/useRides.ts` | Modify — include satellite rides |
| `components/driver/hooks/useDriverMerge.ts` | Simplify — bỏ route optimization |
| `utils/mergedRideProgress.ts` | Modify — update isMergedGuestDroppedOff logic |
| `services/mergeRideService.ts` | Simplify — bỏ calculateOptimalMergeRoute |
| `api/_utils/rideUpdateFieldBuilder.ts` | Modify — allow satellite ride status updates |
| `api/_controllers/rideLock/mergeController.ts` | Simplify — bỏ mergedProgress init |
| `api/_models/rideRequestMergeModel.ts` | Simplify — bỏ mergedProgress in atomic merge |
