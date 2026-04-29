# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a **luxury resort digital concierge PWA** for the InterContinental Danang Sun Peninsula Resort. It supports 6 user roles: Guest, Driver, Admin, Staff, Reception, and Supervisor. Core features include AI-powered buggy/shuttle dispatch, service requests (dining, spa, pool), real-time GPS tracking, and a multilingual AI chatbot (7 languages).

## Commands

### Development
```bash
npm install
npm run dev          # HTTP dev server (port 8007)
npm run dev:https    # HTTPS dev server (requires SSL certs in /certs)
npm run generate-ssl # Generate self-signed SSL certificates
```

### Build & Preview
```bash
npm run build        # Production build via Vite
npm run preview      # Preview production build locally
```

### Testing
```bash
npm run test         # Watch mode (Vitest)
npm run test:run     # Single run (CI mode)
```

### Mobile (Android)
```bash
npm run cap:sync     # Sync web assets to native
npm run build:android
```

### Database
```bash
# Seed/migrate database:
psql -h <DB_HOST> -p <DB_PORT> -U <DB_USER> -d <DB_NAME> -f migrations/buggy_app_intercontinental.sql
npm run update-locations
```

## Architecture

### Monorepo Structure
- **Frontend**: React 19 + TypeScript + Vite, served from root-level source files
- **Backend**: Express 4 + TypeScript (`api/` directory), serves API at `/api/v1/`
- **Database**: PostgreSQL with connection pooling (`api/_config/database.ts`)
- **Dev server**: Vite integrates with Express in development (`api/server.ts`)

### Backend MVC Pattern (`api/`)
```
_routes/       → Express route definitions (feature-based: authRoutes, driverRoutes, rideRequestRoutes...)
_controllers/  → Request handlers, thin layer calling services
_services/     → Business logic (AI assignment, ETA calculation, driver selection)
_models/       → Database query modules (pg pool queries)
_config/       → CORS, rate limiting, DB pool setup
_utils/        → Shared utilities
```

### Frontend Structure
```
pages/         → Login pages per role
components/    → Feature-organized: guest/, admin/, staff/, driver/, supervisor/
hooks/         → ~30 custom hooks (useBuggyBooking, useFleetManagement, useGPSDebouncing...)
contexts/      → LanguageContext, BuggyStatusContext, SuperAdminContext
services/      → API client abstraction + Gemini AI services
utils/         → AI logic, GPS calculations (Haversine), formatting
config/        → Frontend configuration
```

### Key Data Flow: Buggy Booking
1. Guest selects pickup/destination → `useRoomRideCap` checks capacity (max 7/vehicle → auto-splits to multiple requests)
2. `POST /api/v1/ride-requests` → service finds nearest driver (Haversine GPS)
3. Driver receives Web Push notification → accepts → status: `SEARCHING → ASSIGNED → ARRIVING → ON_TRIP → COMPLETED`
4. Guest polls `/api/v1/ride-requests/:id` every 3-5 seconds for live tracking + driver chat

### Role-Based Access
`ProtectedRoute` component enforces role access. Route paths:
- `/login` → Guest
- `/driver-login` → Driver
- `/admin-login` → Admin
- `/staff-login` → Staff
- `/reception-login` → Reception
- `/supervisor-login` → Supervisor

### AI Integration
- **Gemini AI** (`@google/genai`) for NLP-based dispatch commands (voice assistant, chatbot)
- AI embeddings and knowledge base stored in `knowledge_items` DB table
- Chatbot config managed via `chatbot_config` table (admin-configurable)
- `GEMINI_API_KEY` required in `.env`

### Vite Code Splitting
Configured in `vite.config.ts` with manual chunks: `vendor-react`, `vendor-ai`, `driver-module`, `admin-module` — keep large imports within these boundaries to avoid chunk bloat.

## Agent Profiles (`.claude/`)

Two specialist sub-agents are defined:

**`developer` (Opus)** — implement/refactor/fix. Rules:
- Read all related files before writing any code
- Follow existing style/patterns exactly
- Max ~30 lines per function; no nesting >2 levels; use early returns
- Before deleting any file: `grep -r "filename"` to verify zero references, then build to confirm
- Never edit files outside task scope — log to "Known limitations" instead
- End with a files-changed table + edge cases for tester

**`tester` (Sonnet)** — write and run tests after developer finishes. Rules:
- Only write/modify test files, never logic code
- Cover both happy path and edge cases
- Report bugs with: file, line number, input, expected vs actual output
- End with: tests passed/failed count, bug list, overall PASS/FAIL verdict

## In-Progress Work

### Merged Ride Manual Control (2026-04-17) — HOÀN THÀNH (commit 341099f)

**Mục tiêu:** Thay thế hệ thống `mergedProgress` tự động tính toán bằng 2 ride card độc lập, mỗi cái có nút Đón / Trả. Driver tự bấm manual, hoàn toàn tự do về thứ tự. Khi cả 2 ride đều Trả xong → auto complete.

**Spec:** `docs/superpowers/specs/2026-04-17-merge-manual-control-design.md`

#### Đã hoàn thành

| File | Thay đổi |
|------|---------|
| `api/_models/rideRequestQueryModel.ts` | Bỏ CASE WHEN inherit status từ base ride — satellite ride dùng status riêng |
| `api/_models/rideRequestActiveModel.ts` | Bỏ toàn bộ CASE WHEN JOIN logic — mỗi ride trả về field của chính nó |
| `api/_models/rideRequestMergeModel.ts` | Bỏ `merged_progress = 0` khi merge accept |

#### Tất cả đã hoàn thành

### Merged Ride UI Bug Fixes (2026-04-17) — HOÀN THÀNH + E2E VERIFIED

**Mục tiêu:** Fix các bug UI của driver module khi hiển thị và tương tác với merged rides.

#### Đã hoàn thành

| File | Bug | Fix | Verified |
|------|-----|-----|----------|
| `components/driver/CurrentJobCardMerged.tsx` | `onOpenChat` prop nhận nhưng không render — driver không chat được | Thêm fixed footer với nút Chat, ẩn khi all completed | TypeCheck OK |
| `components/driver/CurrentJobCardMerged.tsx` | Map label hiển thị room combined "444+144" thay vì room riêng | Dùng `displayDataMap` để lấy room đã extract | TypeCheck OK |
| `components/driver/CurrentJobCardMerged.tsx` | `vehicleAssignment` bị ignore (`_vehicleAssignment`) | Thêm vehicle badge (Truck icon + số xe) | TypeCheck OK |
| `components/driver/CurrentJobCardMerged.tsx` | Thiếu bottom padding, content bị DriverTabs che | Thêm `pb-[96px]` + Fragment pattern matching `CurrentJobCard` | TypeCheck OK |
| `services/dataService.ts` | `updateRideStatus` build `updatedRide` thiếu `isMerged`, `mergedIntoId`, `guestCount`, `notes`, `segments`, `mergedProgress` → corrupt local cache | Thêm tất cả merged fields vào mapping | E2E verified |
| `components/driver/hooks/useRides.ts` | Polling: khi base ride COMPLETED nhưng satellite còn active → `myRideId = null` → merged card biến mất | Thêm fallback tìm active satellite → point về base ride | E2E verified |

#### E2E Test Results (API-level, chạy trên dev server + remote DB)

| Step | Action | Expected | Result |
|------|--------|----------|--------|
| 1 | Tạo 2 ride (room 408, 329) | SEARCHING | OK |
| 2 | Merge accept (driver 21) | Cả 2 → ARRIVING, is_merged=true | OK |
| 3 | Đón ride A (base 270) | A=ON_TRIP, B=ARRIVING | OK — B không bị ảnh hưởng |
| 4 | Đón ride B (satellite 271) | A=ON_TRIP, B=ON_TRIP | OK |
| 5 | Trả ride A trước B | A=COMPLETED, B=ON_TRIP | OK |
| 6 | **Bug 2 scenario**: base COMPLETED, satellite ON_TRIP | OLD logic: `myRideId=null` (card mất!). NEW logic: card vẫn hiển thị | **Fix hoạt động** |
| 7 | Trả ride B | Cả 2 COMPLETED → active=null → card clear | OK |

**Phát hiện thêm khi test:** Ride 268+269 trên production DB đang ở trạng thái lỗi (base 268 COMPLETED, satellite 269 ARRIVING bị orphan) — chính là Bug 2 xảy ra trên thực tế. Đã cancel ride 269 để dọn dẹp.

#### Bước tiếp theo

- **Guest side**: kiểm tra `MergedTripDetails.tsx` hiển thị đúng trạng thái khi driver thao tác manual — guest poll ride của mình, cần thấy đúng ARRIVING/ON_TRIP/COMPLETED riêng
- **Reception portal**: kiểm tra reception view có hiển thị đúng status độc lập của từng ride trong merge group
- **Edge case chưa test**: driver offline/reconnect giữa chừng merged ride — polling có recover đúng không
- **Edge case chưa test**: 2 driver cùng race nhấn merge accept cùng lúc — đã có lock FOR UPDATE trong DB nhưng chưa test thực tế

#### Quyết định quan trọng

- **Approach:** Per-ride independent status (không dùng bitmask hay object state) — đơn giản nhất, tận dụng status machine có sẵn.
- **Satellite ride status:** Bỏ CASE WHEN inherit từ base ride. Mỗi ride có status riêng. Guest poll ride của mình → thấy đúng trạng thái ngay.
- **`mergedProgress` column:** Giữ column trong DB, không migration — chỉ không dùng nữa ở driver UI. Guest helper `isMergedGuestDroppedOff` đọc `ride.status` thay vì mergedProgress.
- **`segments` field:** Giữ lại để map vẫn có thể hiển thị các điểm đón/trả.
- **Auto-complete:** Khi cả 2 ride COMPLETED → frontend tự detect và clear myRideId. Không cần backend trigger.
- **Local cache integrity:** `updateRideStatus` phải map đầy đủ merged fields từ DB response — thiếu field sẽ corrupt local cache, gây mất `mergedIntoId` trên satellite ride, khiến `CurrentJobCardMerged` không tìm thấy satellite. E2E confirmed backend trả đúng data, nhưng frontend mapping thiếu field.
- **Polling fallback cho merged rides:** Khi base ride COMPLETED trước satellite, polling phải tìm active satellite rồi point về base ride — nếu không merged card sẽ biến mất trong khi satellite vẫn đang chạy. E2E confirmed: OLD logic trả `active=null`, NEW logic trả đúng base ride.
- **Xóa `.claude/rules/`:** Đã xóa folder rules chứa config của project khác (Menas DX v3) để tránh nhầm lẫn context.

### Reception Module i18n + Dashboard Toggle (2026-04-18) — ĐANG LÀM

**Mục tiêu:** (1) Thêm toggle ẩn/hiện dashboard trung tâm vận hành, (2) Fix toàn bộ text hardcoded tiếng Anh trong reception module — chuyển sang dùng `t()` translation keys.

#### Đã hoàn thành

| # | Phần | Trạng thái | Chi tiết |
|---|------|-----------|----------|
| 1 | Toggle ẩn/hiện dashboard stats | ✅ XONG | State `showDashboard` persist vào localStorage, nút Eye/EyeOff ở header dashboard |
| 2 | i18n `ReceptionPortal.tsx` | ✅ XONG | ~60+ hardcoded strings → `t('rp_*')` keys. Bao gồm: status labels, fleet dispatch header, dashboard stats, dispatch config modal, AI assignment modal, pending section, driver fleet section, map legend, merge modal, location modal, ride detail modal, assign driver modal |
| 3 | i18n `PortalHeader.tsx` | ✅ XONG | Dispatch Center title, subtitle, Logout |
| 4 | i18n `ViewModeTabs.tsx` | ✅ XONG | Buggy Fleet / Reports / Performance tab labels |
| 5 | i18n `ReportsView.tsx` | 🔶 ĐANG LÀM | Period/filters/driver labels đã xong, stats cards đang làm dở (Total Rides, Total Guests, Avg Rating done — còn Avg Response Time, table headers, empty states, loading text) |
| 6 | i18n `PerformanceView.tsx` | ❌ CHƯA | Tất cả text vẫn hardcoded English |
| 7 | i18n Mobile components | ❌ CHƯA | `MobileBottomTabBar` ("Dispatch", "Reports"), `MobileStatusBar` ("Online"), `MobileDriverSummary` ("On Trip", "Assigned") |
| 8 | Thêm keys vào `lang.en.ts` + `lang.vi.ts` | ❌ CHƯA | ~80+ keys `rp_*` mới cần thêm vào cả 2 file |
| 9 | TypeCheck + verify | ❌ CHƯA | Build sẽ fail vì dùng `t()` keys chưa tồn tại trong translation files |

#### Bước tiếp theo (theo thứ tự)

1. **Hoàn thành ReportsView.tsx** — còn: Avg Response Time stat, table headers (ID/Guest/Room/Route/Driver/Requested/Completed/Rating), loading text, empty state
2. **PerformanceView.tsx** — tất cả labels: Period, filters, table headers (Rank/Driver/Total Rides/Avg Rating/Avg Response/Avg Trip Time/Performance Score), loading, empty state
3. **Mobile components** — `MobileBottomTabBar` (label "Dispatch"/"Reports"), `MobileStatusBar` (label "Online"), `MobileDriverSummary` ("On Trip"/"Assigned")
4. **Thêm ~80+ keys vào `config/translations/lang.en.ts`** — tất cả `rp_*` keys đã dùng trong code
5. **Thêm ~80+ keys vào `config/translations/lang.vi.ts`** — bản dịch tiếng Việt
6. **TypeCheck** — `npx tsc --noEmit` để verify không lỗi
7. **Test manual** — chuyển ngôn ngữ sang tiếng Việt, kiểm tra tất cả text hiển thị đúng

#### Quyết định quan trọng

- **Prefix `rp_`:** Tất cả translation keys của reception module dùng prefix `rp_` — consistent với convention hiện tại (đã có ~40 keys `rp_*` sẵn).
- **Dashboard toggle persist localStorage:** Key `reception_show_dashboard`, default `true`. Lý do: reception staff có thể muốn ẩn dashboard để tập trung vào pending rides, nhưng khi refresh lại vẫn giữ preference.
- **Không dịch status badge text (ONLINE/BUSY/OFFLINE/ASSIGNED/ON-TRIP/ARRIVING):** Giữ nguyên uppercase English trong driver status pills vì đây là status codes hiển thị nội bộ cho staff, không phải guest-facing text.
- **Không dịch alert() messages:** Các validation alerts (line 868-893) giữ nguyên English vì chúng sẽ được refactor thành toast/modal riêng sau. Dịch alert() bây giờ sẽ tạo thêm work khi refactor.
- **Dùng `t()` trực tiếp thay vì props:** Các sub-components (`PortalHeader`, `ViewModeTabs`, `ReportsView`, `PerformanceView`) tự gọi `useTranslation()` thay vì nhận text qua props — giảm prop drilling, consistent với pattern hiện tại.
- **`subtitleKey` thay vì `subtitle`:** Trong PortalHeader, đổi config object từ `subtitle: 'TEXT'` sang `subtitleKey: 'rp_key'` rồi gọi `t(config.subtitleKey)` — cho phép dynamic translation.

## Environment Variables (`.env`)
```
DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME  # PostgreSQL
GEMINI_API_KEY                                    # Google Gemini AI
PORT                                              # Server port (default 8007)
USE_HTTPS, SSL_KEY_PATH, SSL_CERT_PATH           # Optional HTTPS
```
