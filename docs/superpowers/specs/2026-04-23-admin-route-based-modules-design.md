# Admin Route-Based Module Loading

**Date:** 2026-04-23
**Status:** Approved

## Problem

Admin module dùng `useState<TabType>` để switch giữa 12 tab trong `AdminShell.tsx`. Không có URL cho từng tab — user không bookmark được, browser back/forward không hoạt động, và tất cả tab components load cùng lúc dù chỉ xem 1 tab.

## Solution

Chuyển sang React Router nested routes với lazy loading per-route.

## Route Structure

```
/admin                        → redirect to /admin/locations
/admin/locations              → LocationsTab (lazy)
/admin/menu                   → MenuTab (lazy)
/admin/events                 → EventsTab (lazy)
/admin/promos                 → PromosTab (lazy)
/admin/users                  → UsersTab (lazy, admin only)
/admin/guests                 → GuestsTab (lazy)
/admin/rooms                  → RoomsTab (lazy)
/admin/history                → HistoryTab (lazy)
/admin/fleet                  → FleetTab (lazy)
/admin/vehicles               → VehiclesTab (lazy, admin only)
/admin/resort-ui              → ResortUiTab (lazy, admin only)
/admin/chatbot                → ChatbotModule (lazy, admin only)
```

Default route: `/admin` redirect tới `/admin/locations`.

## Role-Based Access

Tabs có `adminOnly: true` (users, vehicles, resort-ui, chatbot): nếu Supervisor truy cập → silent redirect về `/admin/locations`. Không hiển thị 403 page.

## Component Changes

### AdminShell.tsx
- Bỏ `useState<TabType>` và `renderTab()` switch statement
- Thay bằng `<Outlet />` của React Router
- Giữ nguyên header, tabs bar, layout wrapper
- `useAdminData()` và `useAdminCRUD()` vẫn gọi ở shell level
- Truyền data qua `<Outlet context={...} />`

### AdminTabs.tsx
- Đổi từ `onClick → onTabChange(tabId)` sang `<NavLink to="/admin/xxx">`
- Active state dùng `NavLink` className callback thay vì so sánh `activeTab === tabId`
- Giữ nguyên horizontal scroll, adminOnly filter logic

### Tab Components (LocationsTab, MenuTab, ...)
- Dùng `useOutletContext()` để lấy data từ AdminShell thay vì nhận qua props

### Data Flow

```
Trước:  AdminShell → useAdminData() → pass props → renderTab() → TabComponent
Sau:    AdminShell → useAdminData() → Outlet context → TabComponent dùng useOutletContext()
```

## Lazy Loading & Code Splitting

### Lazy Import Pattern
```typescript
const LocationsTab = lazy(() => import('./tabs/Locations/LocationsTab'));
const MenuTab = lazy(() => import('./tabs/Menu/MenuTab'));
// ... tương tự cho 12 tabs
```

### Suspense
- `<Suspense fallback={<LoadingSpinner />}>` bọc `<Outlet />` trong AdminShell
- Navigate sang tab mới lần đầu → loading spinner → load chunk → render

### Vite Code Splitting
- Bỏ `admin-module` khỏi manual chunks trong `vite.config.ts`
- Vite tự tách chunk per-route khi dùng lazy import

## Polling Logic

- Hiện tại polling dựa vào `tab` state để biết tab nào đang active
- Đổi sang dùng `useLocation().pathname` để xác định tab hiện tại
- HISTORY, FLEET refresh mỗi 30s khi visible — logic giữ nguyên

## Chatbot Sub-Tabs

Chatbot module giữ nguyên 4 sub-tab nội bộ (Provider, Knowledge, Embeddings, Test) — switch bằng state bên trong ChatbotModule, không tạo nested routes.

## Không Thay Đổi

- `AdminHeader` — giữ nguyên
- `useAdminData` data fetching strategy — vẫn fetch all ở shell level
- `useAdminCRUD` — giữ nguyên
- `SuperAdminProvider` context — giữ nguyên
- Chatbot internal sub-tab switching — giữ nguyên

## App.tsx Route Config

```tsx
<Route
  path="/admin"
  element={
    <ProtectedRoute allowedRoles={[UserRole.ADMIN, UserRole.SUPERVISOR]}>
      <AdminDashboardWrapper onLogout={handleLogout} />
    </ProtectedRoute>
  }
>
  <Route index element={<Navigate to="locations" replace />} />
  <Route path="locations" element={<Suspense fallback={<Spinner />}><LocationsTab /></Suspense>} />
  <Route path="menu" element={<Suspense fallback={<Spinner />}><MenuTab /></Suspense>} />
  {/* ... 10 more routes */}
  <Route path="users" element={<AdminOnlyRoute><UsersTab /></AdminOnlyRoute>} />
  {/* ... */}
</Route>
```

`AdminOnlyRoute`: wrapper component kiểm tra role, nếu Supervisor → `<Navigate to="/admin/locations" replace />`.
