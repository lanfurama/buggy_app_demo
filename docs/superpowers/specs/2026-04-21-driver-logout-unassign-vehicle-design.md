# Driver Logout Auto-Unassign Vehicle

**Ngày:** 2026-04-21
**Trạng thái:** Design approved, chờ implementation plan

## Mục tiêu

Khi driver nhấn logout, tự động gọi API unassign vehicle trước khi clear session. Mục đích: tránh tình trạng xe bị "treo" assignment với driver đã offline, gây lệch dữ liệu cho reception/admin view.

## Behavior

### Flow

```
Click Logout (DriverHeader)
   ↓
handleDriverLogout (DriverPortal)
   ↓
Check myCurrentRide
   ├─ Có active ride → toast error → abort (KHÔNG logout)
   └─ Không active ride
        ↓
     Check vehicleAssignment
        ├─ Không có xe → onLogout() ngay
        └─ Có xe
             ↓
         POST /drivers/unassign-vehicle
             ├─ Success → onLogout()
             └─ Fail → toast error → abort (KHÔNG logout)
```

### Edge cases

| Case | Handling |
|------|----------|
| Driver có active ride (ARRIVING / ON_TRIP / ASSIGNED) | Block logout, hiện toast `driver_logout_blocked_active_ride` |
| Có xe, không active ride | Unassign → logout |
| Không có xe | Logout luôn, skip API call |
| Unassign API lỗi (network / backend) | Toast `driver_logout_unassign_failed` + abort. Không logout để tránh data inconsistency |
| Double-click logout khi đang chạy API | Dùng state `loggingOut` disable nút |

### Quyết định thiết kế

- **Chặn logout khi có active ride thay vì force unassign:** Backend đã có guard tương tự ở `api/drivers.js:197-209`. Consistency với business rule hiện tại — driver không được bỏ chuyến giữa chừng.
- **Chặn logout khi unassign API fail:** Nếu cho phép logout dù unassign fail → xe vẫn bị treo assignment, gây lệch data. Thà để driver retry logout còn hơn tạo inconsistent state.
- **Xử lý ở `DriverPortal`, không ở `App.tsx`:** `handleLogout` trong App.tsx dùng chung cho mọi role. Logic unassign chỉ áp dụng cho driver → đóng gói trong driver module, giảm coupling.
- **Không ở `DriverHeader`:** DriverHeader không có access tới `vehicleAssignment` và `rides`. Truyền thêm props sẽ tạo prop drilling không cần thiết.

## Implementation

### Scope

Chỉ sửa file:

1. **`components/DriverPortal.tsx`** — thêm `handleDriverLogout` wrapper, truyền vào `DriverHeader` và các chỗ hiện dùng `onLogout` (line 101, 114, 129 trong bản hiện tại)
2. **`config/translations/lang.vi.ts`** — thêm 2 keys mới
3. **`config/translations/lang.en.ts`** — thêm 2 keys mới

Không sửa backend — endpoint `POST /drivers/unassign-vehicle` đã tồn tại và đủ logic.

### Code changes

**`components/DriverPortal.tsx`** — thêm wrapper:

```ts
const [loggingOut, setLoggingOut] = useState(false);

const handleDriverLogout = useCallback(async () => {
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
}, [myCurrentRide, vehicleAssignment, currentDriverActualId, onLogout, t]);
```

Thay thế chỗ truyền `onLogout` (line 101, 114, 129) bằng `handleDriverLogout`.

### Translation keys

**`lang.vi.ts`:**

```ts
driver_logout_blocked_active_ride: 'Bạn đang có chuyến active, không thể đăng xuất. Hoàn tất chuyến trước.',
driver_logout_unassign_failed: 'Không thể gỡ xe khi đăng xuất. Vui lòng thử lại.',
```

**`lang.en.ts`:**

```ts
driver_logout_blocked_active_ride: 'You have an active ride, cannot logout. Complete the ride first.',
driver_logout_unassign_failed: 'Failed to unassign vehicle during logout. Please try again.',
```

## Testing

Manual test trên dev server với driver test account:

| # | Kịch bản | Expected |
|---|----------|----------|
| 1 | Driver có xe, không ride → logout | Toast success unassign, về login page, DB `driver_vehicle_assignments` row bị xoá/inactivate |
| 2 | Driver có xe + đang ARRIVING → logout | Toast error, vẫn ở DriverPortal, xe giữ nguyên |
| 3 | Driver có xe + đang ON_TRIP → logout | Toast error, vẫn ở DriverPortal |
| 4 | Driver không có xe → logout | Không gọi API, về login page ngay |
| 5 | Double-click logout (với xe) | Chỉ gọi API 1 lần, nút disable trong lúc chạy |
| 6 | Network fail khi unassign | Toast error, driver vẫn ở DriverPortal, xe giữ nguyên |
| 7 | Login lại sau logout-unassign | Hiện `VehicleOnboarding` (vì chưa assign xe) |

## Non-goals

- Không thay đổi backend `unassignVehicleFromDriver`
- Không thay đổi flow logout của các role khác (Admin/Staff/Reception/Supervisor/Guest)
- Không force-cancel active ride
- Không thay đổi generic `handleLogout` trong App.tsx
