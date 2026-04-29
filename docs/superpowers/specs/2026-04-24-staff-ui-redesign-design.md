# Staff Module UI Redesign — Adapted Luxury (Cam & Trắng)

**Date:** 2026-04-24
**Scope:** Staff login page + toàn bộ staff portal module
**Aesthetic:** Adapted luxury — premium typography, glassmorphism nhẹ, cam/trắng chủ đạo

---

## 1. Staff Login Page

### Approach
Tạo component riêng `StaffLoginPremium.tsx` — không sửa shared `StaffLogin.tsx` để các role khác không bị ảnh hưởng.

### Background
- Nền trắng `#ffffff`
- 2 decorative circles:
  - Circle lớn: top-right, gradient `#fb923c → #f97316`, `opacity-0.9`, `border-radius: 50%`
  - Circle nhỏ: bottom-left, gradient `#fed7aa → #fdba74`, `opacity-0.5`, `border-radius: 50%`
- Không dùng ảnh resort, không dùng video

### Login Card
- Glassmorphism: `bg-white/75 backdrop-blur-[20px] border border-white/50`
- `rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.08)]`
- Padding: `p-7`

### Branding Section
- Resort name: `font-family: 'Playfair Display'`, `text-2xl font-bold`, `text-orange-900`, `tracking-[2px] uppercase`
- Subtitle: `font-family: 'Barlow'`, `text-[11px]`, `text-orange-700/70`, `tracking-[3px] uppercase`
- Divider: `w-[50px] h-[2px]` gradient `transparent → #f97316 → transparent`, `mx-auto my-5`
- Role badge: `font-family: 'Barlow'`, `text-[13px] font-semibold`, `text-orange-600`, `tracking-[3px] uppercase`

### Form Inputs
- Label: `font-family: 'Barlow'`, `text-[11px] font-semibold`, `text-orange-900/70`, `tracking-[2px] uppercase`
- Input: `bg-orange-50 border-[1.5px] border-orange-200 rounded-xl`, `text-gray-900`, `font-family: 'Barlow'`
- Input focus: `focus:border-orange-500 focus:ring-2 focus:ring-orange-200`
- Placeholder: `text-orange-300`

### Submit Button
- `bg-gradient-to-r from-orange-600 to-orange-500`
- `rounded-xl text-white font-semibold`
- `shadow-[0_8px_25px_rgba(234,88,12,0.3)]`
- Arrow accent: `→` sau text "Sign In"

### Back Button
- `bg-black/5 border border-black/8 rounded-xl`
- `text-orange-900 text-[13px] font-medium`
- `font-family: 'Barlow'`
- Position: `absolute top-5 left-5`

### Copyright
- `text-orange-900/35 text-[11px]`
- `font-family: 'Barlow'`

---

## 2. Staff Portal — Header (`StaffHeader.tsx`)

### Gradient
- `bg-gradient-to-r from-orange-600 via-orange-500 to-orange-400` (thay thế `from-indigo-600 via-purple-600 to-indigo-700`)

### Avatar
- `w-9 h-9 rounded-xl`
- `bg-white/20 backdrop-blur-sm border-[1.5px] border-white/30`
- Initials: `text-white font-bold text-sm`, `font-family: 'Barlow'`

### User Info
- Name: `text-white text-sm font-semibold`, `font-family: 'Barlow'`
- Department: `text-white/70 text-[10px] font-medium tracking-[1.5px] uppercase`, `font-family: 'Barlow'`

### Action Buttons (alert, logout)
- `w-[34px] h-[34px] rounded-[10px]`
- `bg-white/15 border border-white/20`
- Alert badge: `bg-red-600 border-2 border-orange-600` (thay `border-indigo-600`)

---

## 3. Staff Portal — View Toggle (`StaffFilters.tsx` — view mode section)

### Container
- `bg-white rounded-[14px] p-1 shadow-sm border border-gray-100`
- `mx-3 mt-3`

### Toggle Buttons
- Inactive: `text-gray-400 font-semibold text-[13px] rounded-[11px]`, `font-family: 'Barlow'`
- Active: `bg-gradient-to-r from-orange-600 to-orange-500 text-white shadow-[0_4px_12px_rgba(234,88,12,0.25)]`
- Count badge active: `bg-white/25 text-white`
- Count badge inactive: `bg-gray-100 text-gray-400`

---

## 4. Staff Portal — Department Filters (`StaffFilters.tsx` — filter pills)

### Filter Pills
- `rounded-[10px] px-3.5 py-[7px] border-[1.5px]`
- Inactive: `bg-white border-gray-200 text-gray-500`, `font-family: 'Barlow'`, `text-xs font-semibold`
- Active: `bg-orange-50 border-orange-500 text-orange-600`
- Count: `font-bold text-[11px] opacity-70`

---

## 5. Staff Portal — Request Cards (`StaffRequestCard.tsx`)

### Card Container
- `bg-white rounded-2xl p-3.5 border border-gray-100 shadow-sm`
- `mb-2`

### Left Border (status indicator)
- `before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1`
- PENDING: `bg-gradient-to-b from-amber-500 to-amber-600`
- CONFIRMED: `bg-gradient-to-b from-blue-500 to-blue-600`

### Status Badge
- `inline-block px-2.5 py-[3px] rounded-md text-[10px] font-bold tracking-[0.5px] uppercase`
- PENDING: `bg-amber-100 text-amber-800`
- CONFIRMED: `bg-blue-100 text-blue-800`

### Room Number
- `font-family: 'Playfair Display'`, `text-[28px] font-black text-gray-900`

### Type Badge
- `px-2.5 py-1 rounded-lg text-[10px] font-bold tracking-[1px] uppercase`
- DINING: `bg-amber-100 text-amber-800`
- SPA: `bg-pink-100 text-pink-800`
- POOL: `bg-blue-100 text-blue-800`
- BUTLER: `bg-purple-100 text-purple-800`
- HOUSEKEEPING: `bg-emerald-100 text-emerald-800`

### Wait Time
- Normal: `text-gray-400 text-[11px] font-semibold`
- Urgent (>5min): `text-red-600 font-bold`

### Item Tags
- `px-2.5 py-1 bg-gray-50 border border-gray-100 rounded-lg text-xs text-gray-600`, `font-family: 'Barlow'`

### Action Buttons
- Confirm: `bg-gradient-to-r from-orange-600 to-orange-500 text-white rounded-xl font-bold text-[13px] shadow-[0_4px_12px_rgba(234,88,12,0.2)]`
- Complete: `bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-xl font-bold text-[13px] shadow-[0_4px_12px_rgba(5,150,105,0.2)]`
- Chat: `bg-white border-[1.5px] border-gray-200 rounded-xl w-[42px] h-[42px]`
- Chat badge: `bg-red-600 border-2 border-white`

---

## 6. Staff Portal — Bottom Tabs (`BottomTabBar.tsx`)

### Container
- `fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-gray-100 z-[100]`

### Tab Items
- Inactive icon: `text-gray-300`
- Inactive label: `text-gray-300 text-[10px] font-semibold`, `font-family: 'Barlow'`
- Active icon: `text-orange-600`
- Active label: `text-orange-600`
- Badge: `bg-red-600 text-white` (giữ nguyên)

---

## 7. Staff Portal — Toast (`StaffToast.tsx`)

- Giữ nguyên positioning & logic
- Success: `bg-emerald-500` (giữ nguyên)
- Error: `bg-red-500` (giữ nguyên)

---

## 8. Staff Portal — Tablet Layout (`MasterDetailLayout.tsx`)

- Left panel: `bg-white border-r border-gray-100` (thay `border-gray-200`)
- Right panel: `bg-gray-50/50` (nhẹ hơn)
- Cùng color scheme cam cho header, filters, cards bên trong

---

## 9. Staff Portal — Mobile Detail View (`MobileDetailView.tsx`)

- Top bar: gradient cam match header
- Room number: Playfair Display
- Status badges: cùng style như request cards
- Back button: `bg-white/20 backdrop-blur` glass effect

---

## 10. Staff Portal — Order Detail (`OrderDetail.tsx`)

- Action buttons: cùng style cam/emerald gradient
- Typography: Barlow cho body, Playfair cho room numbers
- Chat section border: `border-orange-200` thay vì `border-gray-200`

---

## 11. Typography — Font Loading

### Barlow font
Thêm Barlow vào Google Fonts import trong `index.html` (Playfair Display đã có sẵn):
```html
<link href="https://fonts.googleapis.com/css2?family=Barlow:wght@300;400;500;600;700;800&family=Playfair+Display:wght@400;700;900&display=swap" rel="stylesheet">
```

### Usage Convention
- `font-serif` (Playfair Display): resort name, room numbers
- `font-sans` hoặc explicit `font-['Barlow']`: tất cả body text, labels, buttons, inputs

---

## 12. Files Changed

| File | Action | Mô tả |
|------|--------|-------|
| `components/login/StaffLoginPremium.tsx` | **CREATE** | Login page riêng cho staff role |
| `pages/StaffLoginPage.tsx` | EDIT | Import `StaffLoginPremium` thay vì shared `StaffLogin` |
| `components/staff/components/StaffHeader.tsx` | EDIT | Đổi color scheme sang cam |
| `components/staff/components/StaffFilters.tsx` | EDIT | Pill-style toggle + cam filter pills |
| `components/staff/components/StaffRequestCard.tsx` | EDIT | Playfair room number + cam buttons |
| `components/staff/components/BottomTabBar.tsx` | EDIT | Active color → cam |
| `components/staff/components/MasterDetailLayout.tsx` | EDIT | Border/bg color update |
| `components/staff/components/MobileDetailView.tsx` | EDIT | Header cam + glass back button |
| `components/staff/components/OrderDetail.tsx` | EDIT | Button colors + typography |
| `components/staff/components/StaffToast.tsx` | EDIT | Minimal — chỉ border/style match nếu cần |
| `components/staff/StaffPortal.tsx` | EDIT | Background color `bg-[#fafafa]` |
| `index.html` | EDIT | Thêm Barlow font import |

---

## 13. Không thay đổi

- `components/login/StaffLogin.tsx` — shared component, giữ nguyên
- Tất cả hooks (`useStaffToasts`, `useStaffFilters`, `useStaffRequests`, etc.) — chỉ UI, không logic
- `services/staffService.ts`, `services/staffUtils.ts` — không thay đổi
- `types.ts` — không thay đổi
- Trang `/in25ad/login` (role selection) — ngoài scope
