# CHANGELOG — Furama Digital Concierge (InterContinental)

---

## Version 2.0 (Current) — March 23, 2026 ~ March 31, 2026

### Architecture & Refactoring
- **Guest Module** tái cấu trúc hoàn toàn thành kiến trúc modular:
  - `BuggyRequest/` — module đặt xe buggy riêng biệt với components, hooks, services, types
  - `ServiceRequest/` — module đặt dịch vụ (Dining, Spa, Pool, Butler) với components, hooks, services
  - `shared/Chat/` — module chat dùng chung với hooks (translation, unread count)
- **Admin Module** tái cấu trúc thành các tab module độc lập:
  - `Fleet/` — báo cáo & thống kê đội xe (biểu đồ, KPI, export CSV)
  - `Guests/` — quản lý khách (filters, form, table)
  - `History/` — lịch sử chuyến đi (filters, table)
  - `Knowledge/` — quản lý cơ sở kiến thức
  - `Chatbot/` — cấu hình chatbot (Knowledge, Provider, Test tabs)
  - `Events/` — quản lý sự kiện resort
  - `Promos/` — quản lý khuyến mãi
  - `Locations/`, `Menu/`, `Rooms/`, `Users/`, `Vehicles/`, `ResortUi/` — tách thành module riêng
- **Staff Module** tái cấu trúc: StaffPortal, OrderDetailModal, StaffFilters, StaffRequestCard, hooks, services
- **Supervisor Module** mới: SupervisorShell, DashboardView với KPI cards, department health, driver performance, live activity feed
- **Gemini Service** tách từ file monolithic (~1200 dòng) thành nhiều module nhỏ:
  - `chatSession`, `client`, `categorize`, `rideParser`, `stepParser`, `translateService`, `ttsService`, `locationUtils`, `mapsService`, `matchLocationWithAI`, v.v.

### Guest Module — Tính năng mới
- **Buggy Booking nâng cao:**
  - Hệ thống Room Ride Capacity — giới hạn số chuyến active mỗi phòng (mặc định 3)
  - Multi-book tự động tách khi số khách vượt sức chứa xe
  - Auto-detect vị trí khách bằng GPS + Haversine matching (bán kính 75m)
  - Ride cancellation với quy tắc theo thời gian (10 phút cho SEARCHING, 5 phút cho ASSIGNED/ARRIVING)
  - ETA tính toán real-time từ vị trí tài xế
  - Ride timers hiển thị thời gian chờ/đi
  - Merged trip details — hiển thị thông tin khi gộp chuyến
  - Driver info card hiển thị tên tài xế, số xe
  - Map overlay hiển thị vị trí trên bản đồ
  - Progress bar theo trạng thái chuyến
  - Unread chat count badge trên nút Buggy
- **Service Request nâng cao:**
  - Service Filters: lọc theo giá, chế độ ăn (dietary), thời gian
  - Service Search: tìm kiếm với gợi ý và lịch sử search
  - Service Cart quản lý giỏ hàng
  - Service History với chi tiết từng order
  - Lost Item Modal — báo cáo đồ thất lạc
  - Menu Item Card/List hiển thị menu dạng card

### Driver Module — Tính năng mới
- **Vehicle Assignment** — tài xế chọn xe trước khi nhận chuyến
- **Fleet Driver Vehicle Assignment Panel** — bảng phân xe cho fleet
- **Driver Navigation Map** — bản đồ navigation cho tài xế
- **Driver Pulse Notification** — thông báo nhấp nháy khi có chuyến mới
- **Merged ride** support — hook `useDriverMerge` xử lý gộp chuyến

### Admin Module — Tính năng mới
- **Fleet Report Dashboard:**
  - Rides Bar Chart, Wait Time Bar Chart, Fleet Donut Chart
  - KPI Summary Row, Driver Performance Table
  - Report Filter Bar với date range
  - Export CSV
- **Chatbot Configuration:**
  - Knowledge Tab: upload file, import URL, Q&A form
  - Provider Tab: cấu hình AI model, config form
  - Test Tab: chat preview, test logs
- **Resort UI Config** — quản lý giao diện theo resort (branding, icons, colors)
- **Supervisor Dashboard** — KPI cards, department health, driver performance, live activity feed

### Backend — Tính năng mới
- **Ride Lock System** — atomic ride assignment tránh race condition (lock → assign → accept)
- **Report API** — endpoints cho fleet statistics, driver performance, ride charts
- **Chatbot API** — config, knowledge CRUD, test endpoints
- **Resort UI Config API** — CRUD cho cấu hình giao diện resort
- **Chat Message API** refactored thành controllers riêng (create, delete, query, readStatus)
- **Ride Request API** refactored (create, query, report, update controllers)
- **Driver Schedule API** — quản lý lịch tài xế
- **Ride Notification Service** — thông báo real-time cho ride events
- **Driver Performance Calculator** — tính toán hiệu suất tài xế
- **AI Provider Service** — abstraction layer cho AI providers
- **File Extract Service** — trích xuất nội dung từ file upload
- **Nearest Driver Algorithm** — thuật toán tìm tài xế gần nhất dựa trên GPS
- **ETA Calculator** — module tính ETA chi tiết

### Internationalization (i18n)
- Thêm hỗ trợ 7 ngôn ngữ: English, Vietnamese, French, Japanese, Korean, Russian, Chinese
- Translation files riêng cho từng ngôn ngữ (`lang.en.ts`, `lang.vi.ts`, `lang.fr.ts`, `lang.ja.ts`, `lang.ko.ts`, `lang.ru.ts`, `lang.zh.ts`)
- i18n Utils module mới

### Configuration
- **Guest UI Config** (`guestUi.ts`) — cấu hình icon, hình ảnh cho giao diện guest
- **Service Visual Config** (`serviceVisual.ts`) — cấu hình visual cho các loại dịch vụ
- **Resort Config** (`resort.config.ts`) — cấu hình chung cho resort
- **Lucide Icon Registry** — centralized icon management

### Database Migrations (InterContinental)
- Sample guests, locations, menu items cho InterContinental
- Chatbot config & test logs tables
- Report indexes, room ride cap index
- Resort UI config seed data
- Staff accounts seed
- Buggy inventory insert

### Utilities
- `buggyAudioUtils.ts` — âm thanh thông báo cho buggy events
- `buggyStatusUtils.ts` — helper functions cho ride status
- `buggyTimeUtils.ts` — format thời gian cho buggy
- `driverETACalculator.ts` — tính toán ETA phức tạp
- `nearestDriverAlgorithm.ts` — thuật toán GPS-based tìm tài xế gần nhất

### Bug Fixes (v2.0.1)
- Fix import `Location` type sai đường dẫn trong `useBuggyLocation.ts` và `locationGeometry.ts`
- Fix import `ReturnType` không tồn tại trong `BuggyIdleView.tsx`

---

## Version 1.0 — March 16, 2026 ~ March 22, 2026

### Core Setup
- **Project khởi tạo** với React 19 + TypeScript + Vite + Express.js + PostgreSQL
- **Capacitor** integration cho mobile app (Android)
- **PWA support** với service worker và manifest

### Authentication & Roles
- Hệ thống đăng nhập theo vai trò: Guest, Admin, Supervisor, Driver, Staff, Reception
- Trang login riêng cho từng role (`/login`, `/admin/login`, `/driver/login`, `/staff/login`, `/reception/login`)
- Protected routes với role-based access control
- User data lưu trữ trong localStorage

### Guest Features
- **Guest Login** — đăng nhập bằng tên + số phòng
- **Guest Home** — trang chủ với hero image, navigation bottom bar
- **Buggy Booking** — đặt xe buggy cơ bản (chọn pickup, destination, số khách)
- **Service Booking** — đặt dịch vụ (Dining, Spa, Pool, Butler)
- **Service Menu** — hiển thị menu dịch vụ
- **Service History** — xem lịch sử đặt dịch vụ
- **Service Chat** — chat với concierge/staff
- **Active Orders** — xem đơn hàng đang hoạt động
- **Guest Account** — profile, chọn ngôn ngữ
- **Ride Status Card** — hiển thị trạng thái chuyến buggy
- **Concierge Chat** — chat real-time với concierge
- **Events List** — danh sách sự kiện resort
- **Notification Bell** — thông báo cho guest
- **Permission Request Modal** — yêu cầu quyền GPS/notification

### Driver Features
- **Driver Portal** — giao diện chính cho tài xế
- **Driver Header** — header với thông tin tài xế
- **Driver Profile Modal** — xem/sửa profile
- **Ride Request Card** — hiển thị yêu cầu chuyến mới
- **Current Job Card** — hiển thị chuyến đang thực hiện
- **Current Job Card Merged** — hiển thị chuyến gộp
- **History Ride Card** — lịch sử chuyến đã hoàn thành
- **Schedule Section** — lịch làm việc
- **Create Ride Modal** — tài xế tự tạo chuyến
- Hooks: `useDriverData`, `useRideActions`, `useRides`

### Admin Features
- **Admin Portal** — giao diện quản trị
- **Admin Tabs** — Locations, Menu, Rooms, Vehicles
- **Locations Tab** — quản lý điểm đón/trả
- **Menu Tab** — quản lý menu dịch vụ
- **Rooms Tab** — quản lý phòng
- **Vehicles Tab** — quản lý đội xe buggy
- **Supervisor Dashboard** — dashboard cơ bản cho supervisor

### Staff Features
- **Staff Portal** — giao diện cho nhân viên (xử lý đơn dịch vụ)

### Reception Features
- **Reception Portal** — giao diện cho lễ tân
- **Leaflet Fallback Map** — bản đồ vị trí xe buggy

### Backend API
- **Authentication API** — login, logout, token management
- **Users API** — CRUD operations cho users
- **Ride Requests API** — tạo, cập nhật, hủy chuyến
- **Service Requests API** — tạo, cập nhật đơn dịch vụ
- **Locations API** — CRUD cho điểm đón/trả
- **Menu Items API** — CRUD cho menu
- **Vehicles API** — quản lý xe buggy
- **Drivers API** — quản lý tài xế
- **Chat Messages API** — gửi/nhận tin nhắn
- **Promotions API** — quản lý khuyến mãi
- **Resort Events API** — quản lý sự kiện
- **Health Check** endpoint

### Services & Utilities
- **Data Service** — API client wrapper
- **Auth Service** — xác thực & phân quyền
- **Gemini Service** — tích hợp Google Gemini AI (monolithic)
- **Gmail User Import Service** — import khách từ Gmail
- **Expired Guest Cleanup Service** — tự động xóa khách hết hạn
- **Buggy Utils** — utility functions cho buggy system
- **AI Assignment Logic (GPS)** — phân công tài xế bằng GPS

### State Management
- **Language Context** — quản lý ngôn ngữ toàn app (sync từ DB mỗi 30 giây)
- **Buggy Status Context** — quản lý trạng thái buggy
- Custom hooks: `useBuggyBookingState`, `useBuggyLocation`, `useRideStatus`, `useRideBooking`, `useDriverLocation`, v.v.

### Configuration
- **InterContinental Config** — cấu hình riêng cho resort InterContinental
- **Furama Config** — cấu hình cho resort Furama
- **Default Translations** — bản dịch mặc định
- **CORS Config** — whitelist domains
- **Rate Limiting** — giới hạn request
- **Database Config** — kết nối PostgreSQL

### Database
- Schema chính `buggy_app_intercontinental.sql` với tất cả tables
- Migration scripts cho timestamps, VIP columns, driver schedules, user read messages

### Documentation
- `INTERCONTINENTAL_DIGITAL_CONCIERGE_DOCUMENT.md` — tài liệu dự án
- `README.md` — hướng dẫn setup
- `PWA_SETUP.md` — hướng dẫn cài PWA

### DevOps & Deployment
- **Vite** build configuration với code splitting
- **Vercel** deployment config
- **SSL Certificates** cho HTTPS development
- **Server.js** — Vite + Express combo dev server

---

> **Ghi chú:** Tất cả commit messages đều là "update" nên phân chia version dựa trên phân tích diff và cấu trúc code thực tế.
