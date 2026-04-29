# Driver Logout Auto-Unassign Vehicle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tự động gỡ phân công xe (vehicle unassign) khi driver đăng xuất; chặn logout nếu driver đang có chuyến active hoặc API unassign fail.

**Architecture:** Tạo wrapper `handleDriverLogout` trong `DriverPortal`, thay thế việc truyền trực tiếp `onLogout` vào `DriverHeader`, `GpsBlockedScreen`, và `VehicleOnboarding`. Wrapper kiểm tra active ride → gọi `POST /drivers/unassign-vehicle` (nếu có xe) → gọi `onLogout()` gốc từ App.tsx. Toast hiển thị qua `useToast` context đã có.

**Tech Stack:** React 19 + TypeScript, Vite, `apiClient` wrapper, `useToast` context, `useTranslation` context.

**Spec:** `docs/superpowers/specs/2026-04-21-driver-logout-unassign-vehicle-design.md`

---

## File Structure

**Modify:**
- `config/translations/lang.vi.ts` — thêm 2 translation keys mới cuối block unassign
- `config/translations/lang.en.ts` — thêm 2 translation keys mới tương ứng
- `components/DriverPortal.tsx` — import `apiClient` + `useToast`, thêm state `loggingOut`, thêm `handleDriverLogout`, thay 3 chỗ truyền `onLogout` thành `handleDriverLogout`

**Không thay đổi:**
- Backend (endpoint `POST /drivers/unassign-vehicle` đã đủ logic)
- `App.tsx` handleLogout (generic cho mọi role, không nên coupling)
- `DriverHeader.tsx`, `GpsBlockedScreen.tsx`, `VehicleOnboarding.tsx` (chỉ nhận `onLogout` callback, không cần sửa)

---

## Testing Strategy

Project pattern: chỉ test utils và hooks thuần (xem `components/staff/hooks/__tests__/`, `utils/*.test.ts`). Component-level glue như `DriverPortal` không có test — heavy mocking của `useRides`, `useVehicleAssignment`, `apiClient`, Context providers không tương xứng với ROI.

**Plan áp dụng:**
- TypeCheck (`npx tsc --noEmit`) — verify translation keys exist và types đúng
- Manual verification trên dev server với test driver account — match precedent module Reception trong CLAUDE.md
- Không viết unit test component

---

### Task 1: Thêm translation keys (Vietnamese)

**Files:**
- Modify: `config/translations/lang.vi.ts` (thêm sau line 403, trước line 404 `driver_vehicle_filter_placeholder`)

- [ ] **Step 1: Mở file và tìm vị trí chèn**

Mở `config/translations/lang.vi.ts`. Tìm cụm:

```ts
  'driver_vehicle_unassign_success': 'Đã bỏ phân công xe',
  'driver_vehicle_unassign_failed': 'Bỏ phân công xe thất bại. Vui lòng thử lại.',
  'driver_vehicle_filter_placeholder': 'Tìm theo biển số hoặc mẫu xe...',
```

- [ ] **Step 2: Thêm 2 keys mới**

Sửa thành:

```ts
  'driver_vehicle_unassign_success': 'Đã bỏ phân công xe',
  'driver_vehicle_unassign_failed': 'Bỏ phân công xe thất bại. Vui lòng thử lại.',
  'driver_logout_blocked_active_ride': 'Bạn đang có chuyến active, không thể đăng xuất. Hoàn tất chuyến trước.',
  'driver_logout_unassign_failed': 'Không thể gỡ xe khi đăng xuất. Vui lòng thử lại.',
  'driver_vehicle_filter_placeholder': 'Tìm theo biển số hoặc mẫu xe...',
```

- [ ] **Step 3: Không commit — chờ Task 2 rồi commit chung translations**

---

### Task 2: Thêm translation keys (English)

**Files:**
- Modify: `config/translations/lang.en.ts` (thêm sau line 404, trước line 405 `driver_vehicle_filter_placeholder`)

- [ ] **Step 1: Mở file và tìm vị trí chèn**

Mở `config/translations/lang.en.ts`. Tìm cụm:

```ts
  'driver_vehicle_unassign_success': 'Vehicle unassigned',
  'driver_vehicle_unassign_failed': 'Failed to unassign vehicle. Please try again.',
  'driver_vehicle_filter_placeholder': 'Search by plate or model...',
```

- [ ] **Step 2: Thêm 2 keys mới**

Sửa thành:

```ts
  'driver_vehicle_unassign_success': 'Vehicle unassigned',
  'driver_vehicle_unassign_failed': 'Failed to unassign vehicle. Please try again.',
  'driver_logout_blocked_active_ride': 'You have an active ride, cannot logout. Complete the ride first.',
  'driver_logout_unassign_failed': 'Failed to unassign vehicle during logout. Please try again.',
  'driver_vehicle_filter_placeholder': 'Search by plate or model...',
```

- [ ] **Step 3: Chạy TypeCheck**

Run: `npx tsc --noEmit`
Expected: PASS (0 errors). Nếu có lỗi liên quan đến translation keys types, verify file structure match với keys khác trong object.

- [ ] **Step 4: Commit translations**

```bash
git add config/translations/lang.vi.ts config/translations/lang.en.ts
git commit -m "feat(i18n): add driver logout toast keys for unassign flow"
```

---

### Task 3: Thêm `handleDriverLogout` wrapper trong DriverPortal

**Files:**
- Modify: `components/DriverPortal.tsx`

Thay đổi: (1) thêm import `apiClient` và `useToast`, (2) thêm state `loggingOut`, (3) thêm `handleDriverLogout` callback, (4) thay 3 chỗ truyền `onLogout` — line 101 (`VehicleOnboarding`), line 114 (`GpsBlockedScreen`), line 129 (`DriverHeader`).

- [ ] **Step 1: Thêm import**

Tìm dòng (line 28):

```ts
import { getPendingRides, getHistoryRides, getCurrentRide } from './driver/utils/rideFilters';
```

Sửa thành (thêm 2 dòng import dưới):

```ts
import { getPendingRides, getHistoryRides, getCurrentRide } from './driver/utils/rideFilters';
import { apiClient } from '../services/apiClient';
import { useToast } from '../hooks/useToast';
```

- [ ] **Step 2: Thêm toast hook và state `loggingOut`**

Tìm dòng (khoảng line 37):

```ts
    const { t } = useTranslation();
```

Thêm 2 dòng ngay sau:

```ts
    const { t } = useTranslation();
    const toast = useToast();
    const [loggingOut, setLoggingOut] = useState(false);
```

- [ ] **Step 3: Thêm `handleDriverLogout` callback**

Tìm dòng (khoảng line 88, sau `handleLoadMore`):

```ts
    const handleLoadMore = useCallback(() => setHistoryLimit(prev => prev + 30), []);
```

Thêm block mới ngay sau:

```ts
    const handleLoadMore = useCallback(() => setHistoryLimit(prev => prev + 30), []);

    const handleDriverLogout = useCallback(async () => {
        if (loggingOut) return;
        if (myCurrentRide) {
            toast.error(t('driver_logout_blocked_active_ride'));
            return;
        }
        if (vehicleAssignment?.vehicle_id && currentDriverActualId) {
            try {
                setLoggingOut(true);
                await apiClient.post('/drivers/unassign-vehicle', {
                    driver_id: currentDriverActualId,
                });
            } catch (err) {
                const msg = err instanceof Error && err.message?.trim() ? err.message.trim() : '';
                toast.error(msg || t('driver_logout_unassign_failed'));
                setLoggingOut(false);
                return;
            }
        }
        onLogout();
    }, [loggingOut, myCurrentRide, vehicleAssignment, currentDriverActualId, onLogout, toast, t]);
```

- [ ] **Step 4: Thay `onLogout` tại VehicleOnboarding (line ~101)**

Tìm:

```tsx
            <VehicleOnboarding
                driverId={currentDriverActualId}
                driverName={(driverInfo.name || '').replace(/^Mr\.\s*/i, '').trim() || driverInfo.name || ''}
                onAssignmentSuccess={handleAssignmentChange}
                onLogout={onLogout}
            />
```

Sửa thành:

```tsx
            <VehicleOnboarding
                driverId={currentDriverActualId}
                driverName={(driverInfo.name || '').replace(/^Mr\.\s*/i, '').trim() || driverInfo.name || ''}
                onAssignmentSuccess={handleAssignmentChange}
                onLogout={handleDriverLogout}
            />
```

- [ ] **Step 5: Thay `onLogout` tại GpsBlockedScreen (line ~114)**

Tìm:

```tsx
            <GpsBlockedScreen
                onRetry={retryGps}
                onExit={onLogout}
                exitLabel={t('gps_blocked_logout_exit')}
                exitIcon="logout"
                theme="driver"
            />
```

Sửa thành:

```tsx
            <GpsBlockedScreen
                onRetry={retryGps}
                onExit={handleDriverLogout}
                exitLabel={t('gps_blocked_logout_exit')}
                exitIcon="logout"
                theme="driver"
            />
```

- [ ] **Step 6: Thay `onLogout` tại DriverHeader (line ~129)**

Tìm:

```tsx
            <DriverHeader
                driverInfo={driverInfo}
                schedules={schedules}
                currentDriverId={currentDriverId}
                onLogout={onLogout}
                onOpenProfile={handleOpenProfile}
            />
```

Sửa thành:

```tsx
            <DriverHeader
                driverInfo={driverInfo}
                schedules={schedules}
                currentDriverId={currentDriverId}
                onLogout={handleDriverLogout}
                onOpenProfile={handleOpenProfile}
            />
```

- [ ] **Step 7: TypeCheck**

Run: `npx tsc --noEmit`
Expected: PASS (0 errors).

Nếu lỗi "Property 'vehicle_id' does not exist" — verify `DriverVehicleAssignment` type trong `components/driver/VehicleSelector.tsx` có field `vehicle_id`. Nếu field tên khác (ví dụ `vehicleId`), điều chỉnh ở Step 3.

- [ ] **Step 8: Commit**

```bash
git add components/DriverPortal.tsx
git commit -m "feat(driver): auto-unassign vehicle on logout, block if active ride"
```

---

### Task 4: Manual verification trên dev server

**Tiền đề:** Cần PostgreSQL DB test + driver test account có quyền đăng nhập + ít nhất 1 xe AVAILABLE trong DB.

- [ ] **Step 1: Khởi động dev server**

Run: `npm run dev`
Expected: Server chạy tại `http://localhost:8007`, không lỗi build.

- [ ] **Step 2: Test case 1 — Driver có xe, không có ride → logout**

1. Mở browser tới `http://localhost:8007/driver/login`
2. Đăng nhập bằng driver test account (vd: ID 21)
3. Nếu chưa assign xe: assign vehicle qua VehicleOnboarding
4. Nhấn nút logout ở header → chọn confirm

Expected:
- Không có toast error
- Redirect về `/driver/login`
- Query DB: `SELECT * FROM driver_vehicle_assignments WHERE driver_id = 21 AND status = 'ACTIVE'` → 0 row (hoặc row với status khác tuỳ implementation của stored function `unassign_vehicle_from_driver`)

- [ ] **Step 3: Test case 2 — Driver có xe + đang ARRIVING → logout**

1. Đăng nhập lại driver test account
2. Assign xe
3. Mở tab khác, đăng nhập Reception (`/reception/login`)
4. Reception tạo 1 ride → assign cho driver test → driver accept → status: ARRIVING
5. Quay lại tab driver, nhấn logout

Expected:
- Toast error: "Bạn đang có chuyến active, không thể đăng xuất. Hoàn tất chuyến trước."
- Vẫn ở DriverPortal (không redirect)
- DB: vehicle assignment vẫn ACTIVE

- [ ] **Step 4: Test case 3 — Driver có xe + đang ON_TRIP → logout**

1. Tiếp nối state từ Step 3
2. Driver nhấn "Đón khách" → status: ON_TRIP
3. Nhấn logout

Expected: Giống Step 3 — block logout với toast error.

- [ ] **Step 5: Test case 4 — Hoàn tất ride rồi logout**

1. Tiếp nối từ Step 4
2. Driver nhấn "Trả khách" → status: COMPLETED
3. Nhấn logout

Expected:
- Logout thành công
- Vehicle unassigned trong DB

- [ ] **Step 6: Test case 5 — Driver không có xe → logout**

1. Đăng nhập driver account khác (hoặc account vừa logout ở Step 5)
2. Nếu thấy VehicleOnboarding screen: nhấn nút logout trong screen đó (đã được nối vào `handleDriverLogout` ở Step 4 Task 3)

Expected:
- Logout thành công ngay, không có API call unassign (kiểm tra Network tab: chỉ có `/logout` hoặc tương đương, không có `/drivers/unassign-vehicle`)

- [ ] **Step 7: Test case 6 — Double-click logout khi có xe**

1. Đăng nhập, assign xe
2. Nhấn logout, confirm
3. Trong confirmation dropdown (nếu có), nhấn nhanh 2 lần nút confirm

Expected:
- Chỉ 1 API call `/drivers/unassign-vehicle` (kiểm tra Network tab)
- State `loggingOut` chặn call thứ 2

- [ ] **Step 8: Test case 7 — Unassign API fail (simulated)**

1. Trong DevTools Network tab: bật "Offline" hoặc tạo custom block rule cho URL `/drivers/unassign-vehicle` trả về 500
2. Đăng nhập, assign xe, nhấn logout

Expected:
- Toast error: "Không thể gỡ xe khi đăng xuất. Vui lòng thử lại." (hoặc message từ server nếu có)
- Vẫn ở DriverPortal (không redirect)
- Tắt offline/bỏ block → retry logout → thành công

- [ ] **Step 9: Test case 8 — Switch ngôn ngữ sang tiếng Anh**

1. Đổi ngôn ngữ sang English (nếu UI có nút)
2. Lặp lại case 2 (có active ride → logout)

Expected: Toast "You have an active ride, cannot logout. Complete the ride first."

- [ ] **Step 10: Cleanup test data**

Query DB để đảm bảo không để lại ride/xe orphan:

```sql
-- Cancel test rides nếu cần
UPDATE ride_requests SET status = 'CANCELLED' WHERE id IN (<test_ride_ids>);
-- Verify vehicle assignments
SELECT * FROM driver_vehicle_assignments WHERE driver_id = <test_driver_id>;
```

---

### Task 5: Cập nhật CLAUDE.md với ghi chú hoàn tất (optional)

**Files:**
- Modify: `CLAUDE.md` (phần "In-Progress Work")

- [ ] **Step 1: Thêm entry vào cuối section "In-Progress Work"**

Thêm vào cuối section, trước phần `## Environment Variables`:

```markdown
### Driver Logout Auto-Unassign (2026-04-21) — HOÀN THÀNH

**Mục tiêu:** Khi driver logout, auto-call API unassign vehicle trước; chặn logout nếu có active ride.

**Spec:** `docs/superpowers/specs/2026-04-21-driver-logout-unassign-vehicle-design.md`
**Plan:** `docs/superpowers/plans/2026-04-21-driver-logout-unassign-vehicle.md`

#### Đã hoàn thành

| File | Thay đổi |
|------|---------|
| `components/DriverPortal.tsx` | Thêm `handleDriverLogout` wrapper — check active ride, unassign vehicle, rồi mới logout. Thay 3 chỗ truyền `onLogout` (DriverHeader, GpsBlockedScreen, VehicleOnboarding) |
| `config/translations/lang.vi.ts`, `lang.en.ts` | Thêm 2 keys: `driver_logout_blocked_active_ride`, `driver_logout_unassign_failed` |

#### Quyết định quan trọng

- **Chặn logout khi có active ride:** Consistency với backend guard ở `api/drivers.js:197-209`. Không force-cancel ride.
- **Chặn logout khi unassign API fail:** Thà retry còn hơn để xe treo assignment, gây data inconsistency cho reception/admin view.
- **Xử lý ở `DriverPortal`, không ở `App.tsx`:** Generic `handleLogout` dùng cho mọi role; logic unassign chỉ cho driver → đóng gói module-local.
```

- [ ] **Step 2: Commit**

```bash
git add CLAUDE.md
git commit -m "docs: mark driver logout auto-unassign feature complete"
```

---

## Self-Review Checklist

Sau khi hoàn tất tất cả task:

- [ ] Spec coverage: tất cả bullet trong spec có task tương ứng? (active ride guard ✓, unassign API call ✓, double-click guard ✓, i18n keys ✓)
- [ ] Placeholder scan: không có "TBD", "TODO", "handle edge cases" chung chung?
- [ ] Type consistency: `vehicle_id` dùng nhất quán với `DriverVehicleAssignment` type?
- [ ] Tất cả commit đã push? (chạy `git log origin/main..HEAD`)

---

## Known Limitations / Out of Scope

- **Concurrent logout**: 2 session cùng driver cùng nhấn logout → cả 2 gọi API unassign. Backend idempotent nên không sao, nhưng UX có thể hiện 1 toast error ở 1 session. Chưa handle.
- **Network slow (>10s)**: Chưa có timeout cho `apiClient.post`. Dùng default của apiClient.
- **Other roles**: Chỉ áp dụng cho Driver. Staff/Reception/Admin/Supervisor logout không thay đổi.
- **Force logout by admin**: Nếu admin kick driver offline, flow này không chạy (admin tự unassign bên admin portal). Out of scope.
