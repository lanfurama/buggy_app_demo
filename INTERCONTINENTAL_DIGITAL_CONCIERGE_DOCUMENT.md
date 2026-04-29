# DIGITAL CONCIERGE PLATFORM
## Hệ Thống Quản Gia Số & Điều Phối Thông Minh Cho Resort Cao Cấp

> **Phiên bản tài liệu:** 3.0 — Bản tổng quát (resort-agnostic)
> **Cập nhật:** 16/04/2026
> **Mục đích:** Tài liệu vận hành + nội dung trình bày (presentation-ready)
> **Đối tượng:** Ban lãnh đạo, Vận hành, Khách hàng (Guest), Tài xế (Driver), Lễ tân (Reception), Giám sát (Supervisor), Nhân viên dịch vụ (Staff), Quản trị (Admin).

---

## MỤC LỤC

1. [Tổng quan hệ thống](#1-tổng-quan-hệ-thống)
2. [Kiến trúc & công nghệ](#2-kiến-trúc--công-nghệ)
3. [Hệ sinh thái 6 vai trò người dùng](#3-hệ-sinh-thái-6-vai-trò-người-dùng)
4. [Dịch vụ Buggy / Shuttle — Điều phối AI](#4-dịch-vụ-buggy--shuttle--điều-phối-ai)
5. [Dịch vụ tại resort (F&B, Spa, Pool, Butler, Housekeeping)](#5-dịch-vụ-tại-resort)
6. [Trợ lý AI đa ngôn ngữ (Chatbot & Voice)](#6-trợ-lý-ai-đa-ngôn-ngữ)
7. [Nền tảng đa thương hiệu (Multi-tenant)](#7-nền-tảng-đa-thương-hiệu-multi-tenant)
8. [Báo cáo & Phân tích vận hành](#8-báo-cáo--phân-tích-vận-hành)
9. [Hệ thống thông báo](#9-hệ-thống-thông-báo)
10. [PWA & trải nghiệm di động](#10-pwa--trải-nghiệm-di-động)
11. [Quy định vận hành chuẩn (SOP)](#11-quy-định-vận-hành-chuẩn-sop)
12. [Giá trị kinh doanh & KPI](#12-giá-trị-kinh-doanh--kpi)
13. [Lộ trình triển khai](#13-lộ-trình-triển-khai)
14. [Từ điển thuật ngữ](#14-từ-điển-thuật-ngữ)
15. [Phụ lục — Gợi ý bố cục slide](#15-phụ-lục--gợi-ý-bố-cục-slide)

---

## 1. TỔNG QUAN HỆ THỐNG

### 1.1. Digital Concierge là gì?
**Digital Concierge Platform** là nền tảng **PWA (Progressive Web App)** đóng vai trò "quản gia kỹ thuật số" cho resort cao cấp, thay thế tổng đài nội bộ + menu giấy + điện đàm tài xế bằng một hệ thống điều phối AI thống nhất.

Một ứng dụng — nhiều trải nghiệm:
- **Khách** đặt xe, gọi món, book spa, nhắn lễ tân bằng 7 ngôn ngữ.
- **Tài xế** nhận yêu cầu thông minh, gộp chuyến tối ưu.
- **Lễ tân / Giám sát** điều hành đội xe trên bản đồ thời gian thực.
- **Quản trị** cấu hình dịch vụ, giá, menu, AI chatbot, thương hiệu.

### 1.2. Vấn đề hiện tại mà hệ thống giải quyết

| Vấn đề truyền thống | Giải pháp của Digital Concierge |
|---|---|
| Khách gọi điện đặt xe buggy → lễ tân bộ đàm cho tài xế → mất 5–10 phút | Khách đặt xe qua QR phòng → AI tự gán tài xế gần nhất trong < 10 giây |
| Tài xế chạy rỗng (empty run), không biết ai đang chờ | Gợi ý gộp chuyến (pooled ride) giảm 30–40% quãng đường rỗng |
| Khách quốc tế bất đồng ngôn ngữ | Chatbot AI hỗ trợ 7 ngôn ngữ, voice-to-text |
| Báo cáo vận hành rời rạc, thủ công | Dashboard realtime: rides/h, wait time, driver performance |
| Mỗi resort 1 app → khó mở rộng | Multi-tenant: một codebase, nhiều resort, white-label |

### 1.3. Đề xuất giá trị (Value Proposition)

> **Nâng trải nghiệm khách** + **Giảm tải nhân sự vận hành** + **Tăng hiệu suất đội xe** — tất cả trên một PWA không cần cài đặt.

---

## 2. KIẾN TRÚC & CÔNG NGHỆ

### 2.1. Sơ đồ kiến trúc tổng thể

```
┌──────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER (PWA)                         │
│  Guest App • Driver App • Reception • Admin • Staff          │
│  React 19 + TypeScript + Vite + Tailwind CSS 4               │
│  Capacitor 6 → iOS/Android native wrapper                    │
└───────────────────────────┬──────────────────────────────────┘
                            │ HTTPS / REST / Polling
┌───────────────────────────▼──────────────────────────────────┐
│                   API LAYER (/api/v1/*)                       │
│  Express 4 + TypeScript                                       │
│  Routes → Controllers → Services → Models                     │
│  Rate limiting • CORS • JWT auth • Pino structured logs       │
└─────────┬─────────────────┬────────────────┬─────────────────┘
          │                 │                │
          ▼                 ▼                ▼
┌──────────────┐   ┌──────────────┐  ┌──────────────────┐
│ PostgreSQL   │   │ AI Providers │  │ Push / Email     │
│ + pgvector   │   │ Gemini /     │  │ web-push /       │
│ Connection   │   │ OpenAI /     │  │ Nodemailer SMTP  │
│ pooling      │   │ OpenRouter   │  │                  │
└──────────────┘   └──────────────┘  └──────────────────┘
```

### 2.2. Stack công nghệ chính

| Lớp | Công nghệ | Vai trò |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 6 | UI SPA + PWA |
| Styling | Tailwind CSS 4, Lucide Icons | Design system, icon |
| Charts | Recharts 3.8 | Biểu đồ dashboard |
| Mobile | Capacitor 6 | Build native Android/iOS |
| Backend | Node.js + Express 4 + TS | API server |
| Database | PostgreSQL 12+ với pgvector | Data + embeddings AI |
| AI | Google Gemini, OpenAI, OpenRouter | Chatbot + embeddings |
| Realtime | Polling 3–5s + Web Push | Cập nhật trạng thái chuyến |
| QR | html5-qrcode | Quét mã điểm đón |
| Logging | Pino | Structured JSON logs |

### 2.3. Code splitting & hiệu năng
- Manual chunks: `vendor-react`, `vendor-ai`, `driver-module`, `admin-module`.
- Lazy load toàn bộ portal của role → khách chỉ tải ~200KB ban đầu.
- Service worker + PWA manifest → cài đặt như app native ("Add to Home Screen").

---

## 3. HỆ SINH THÁI 6 VAI TRÒ NGƯỜI DÙNG

### 3.1. Ma trận phân quyền

| Vai trò | Đăng nhập | Chức năng chính |
|---|---|---|
| **Guest** (Khách) | Số phòng + mã check-in | Đặt buggy, gọi món, book spa/pool, chat AI, gia hạn stay, đánh giá |
| **Driver** (Tài xế) | Email + mật khẩu | Nhận chuyến, GPS realtime, gộp chuyến, chat với khách, ca 10h |
| **Reception** (Lễ tân) | Nhân viên | Điều phối đội xe, tạo chuyến thủ công, xử lý yêu cầu dịch vụ |
| **Staff** (Nhân viên dịch vụ) | Nhân viên | Xử lý đơn theo bộ phận (Dining, Spa, Pool, Butler, Housekeeping) |
| **Supervisor** (Giám sát) | Tài khoản nâng cao | Giám sát vận hành, báo cáo KPI, xử lý ngoại lệ |
| **Admin** (Quản trị) | Tài khoản gốc | Cấu hình toàn hệ thống: menu, giá, AI, thương hiệu, user |

### 3.2. Các trang đăng nhập chuẩn

```
/login              → Guest (có QR phòng)
/driver-login       → Driver
/reception-login    → Reception
/staff-login        → Staff (chọn bộ phận)
/supervisor-login   → Supervisor
/admin-login        → Admin
```

`ProtectedRoute` component sẽ chặn truy cập ngoài quyền hạn và redirect về đúng login page.

---

## 4. DỊCH VỤ BUGGY / SHUTTLE — ĐIỀU PHỐI AI

### 4.1. Vòng đời một chuyến đi

```
 IDLE ──► SEARCHING ──► ASSIGNED ──► ARRIVING ──► ON_TRIP ──► COMPLETED
                │            │           │             │
                └────────────┴───────────┴─────────────┴─► CANCELLED
```

| Trạng thái | Ý nghĩa | Chủ thể kích hoạt |
|---|---|---|
| IDLE | Đã tạo, chưa tìm xe | Hệ thống |
| SEARCHING | AI đang gán tài xế | Hệ thống |
| ASSIGNED | Đã có tài xế nhận | Driver |
| ARRIVING | Tài xế đang đến điểm đón | Driver |
| ON_TRIP | Khách đã lên xe | Driver |
| COMPLETED | Đã trả khách | Driver |
| CANCELLED | Hủy trước khi đón | Guest / Reception |

### 4.2. Quy trình khách đặt xe (Guest flow)

1. **Truy cập** — Quét QR phòng **hoặc** mở app.
2. **Chọn điểm đón** — Tự động nhận GPS, hoặc chọn thủ công từ danh sách địa điểm (Villa, Lobby, Beach Club…).
3. **Chọn điểm đến** — Autocomplete từ danh mục địa điểm của resort.
4. **Số khách** — Tối đa **7 khách/xe**. Nhập > 7 → hệ thống **Split Orders** thành nhiều đơn.
5. **Ghi chú đặc biệt** — "Nhiều hành lý", "Có xe đẩy em bé", "Khách VIP"…
6. **Xác nhận** — Âm báo + rung thiết bị → trạng thái chuyển SEARCHING.

### 4.3. Thuật toán gán chuyến (AI Dispatch)

AI Dispatch cân nhắc đồng thời nhiều yếu tố:

| Yếu tố | Trọng số gợi ý | Mô tả |
|---|---|---|
| Khoảng cách Haversine | Cao | Tài xế gần nhất (đơn vị: mét) |
| Thời gian rảnh | Trung bình | Tài xế chờ lâu nhất được ưu tiên |
| Chain trip | Trung bình | Tài xế vừa hoàn thành chuyến gần điểm đón mới |
| Loại xe (VIP/Normal) | Cao | Khách ở room type VIP → gán xe VIP |
| Trạng thái GPS | Bắt buộc | Chỉ chọn tài xế có định vị tươi (< 3 phút) |

### 4.4. Gộp chuyến thông minh (Pooled / Merged Rides)

**Tình huống:** 2 khách khác phòng cùng đi từ khu Villa ra Lobby trong cùng cửa sổ 3 phút.

**Hệ thống:**
1. Phát hiện tính tương thích lộ trình.
2. Gợi ý tài xế: "Gộp thêm chuyến R#2241?"
3. Tài xế nhận → endpoint atomic `POST /api/v1/rides/merge-accept` khóa cả hai đơn.
4. Hiển thị **route segments**: Pickup A → Pickup B → Dropoff A → Dropoff B.
5. Progress bar `mergedProgress` theo từng bước (0 … 2 × số đoạn).
6. `POST /api/v1/ride-requests/:id/advance-merged-progress` để tiến bước.

**Lợi ích:**
- Giảm thời gian chờ khách thứ 2 từ ~8 phút xuống ~2 phút.
- Tăng utilization xe **30–40%** vào giờ cao điểm.

### 4.5. Portal tài xế — Tính năng chính

| Tính năng | Mô tả |
|---|---|
| **Vehicle assignment** | Đầu ca, tài xế bắt buộc chọn xe đang cầm lái (ảnh hưởng hiển thị biển số cho khách) |
| **GPS gate** | Nếu không cấp quyền định vị → màn hình `GpsBlockedScreen` chặn app |
| **Current job banner** | Thẻ nổi hiển thị chuyến hiện tại + ETA + tên khách + điều hướng |
| **Merge suggestions** | Card gợi ý gộp chuyến phù hợp |
| **Chat trực tiếp** | Nhắn tin với khách để xác nhận điểm đón |
| **Shift 10 giờ** | Toggle online/offline; hệ thống sync ca làm với backend |
| **History tab** | Lịch sử 30+ chuyến gần nhất, filter theo trạng thái |
| **Manual ride** | Tạo chuyến khi gặp khách trực tiếp (nút +) |

### 4.6. Portal lễ tân / giám sát — Trung tâm điều hành

- **Bản đồ Google Maps**: Marker xanh = rảnh, cam = đang có khách, xám = offline.
- **Danh sách xe & tài xế**: Trạng thái, số chuyến hôm nay, thời gian online.
- **Queue chuyến**: Pending / Active / Completed.
- **Manual dispatch**: Tạo chuyến thay khách hoặc đổi tài xế.
- **Force merge**: Ép gộp 2 chuyến (dùng trong giờ cao điểm).
- **Voice Assistant** (xem §6.4): "Gửi xe đón khách phòng 305 đi Citron ngay" → AI tạo đơn.

---

## 5. DỊCH VỤ TẠI RESORT

### 5.1. Các loại dịch vụ hỗ trợ

Hệ thống quản lý **Service Requests** tập trung cho các bộ phận:

| Loại | Mô tả | Bộ phận xử lý |
|---|---|---|
| **DINING** | Gọi món từ menu (room service, bar) | Nhà hàng / Bếp |
| **SPA** | Đặt liệu trình spa | Spa |
| **POOL** | Yêu cầu tại hồ bơi (khăn, đồ uống) | Pool attendant |
| **BUTLER** | Quản gia, concierge tổng hợp | Lễ tân |
| **HOUSEKEEPING** | Dọn phòng, yêu cầu amenities | Buồng phòng |
| **BUGGY** | Đặt xe nội khu (đã mô tả ở §4) | Đội tài xế |
| **EXTEND_STAY** | Xin gia hạn check-out | Lễ tân + Quản lý |

### 5.2. Vòng đời yêu cầu dịch vụ

```
PENDING ──► CONFIRMED ──► IN_PROGRESS ──► COMPLETED
                                       └──► CANCELLED
```

1. Khách đặt qua app (có thể kèm ảnh, QR địa điểm).
2. Thông báo in-app + email đến nhân viên bộ phận đúng.
3. Staff confirm → chuẩn bị.
4. Staff complete → khách được mời đánh giá.

### 5.3. Portal nhân viên dịch vụ

- Queue theo bộ phận (tab Dining, Spa, Pool…).
- Filter theo trạng thái, số phòng, thời gian.
- Modal chi tiết đơn: danh sách món, ghi chú, yêu cầu đặc biệt.
- Toast realtime khi có đơn mới.

### 5.4. QR code điểm đón linh hoạt
Resort có thể dán QR code tại các điểm vật lý (ví dụ: "Pool Bar — Bàn 3"). Khi khách quét:
```json
{ "locationId": "pool_bar_t3", "locationName": "Pool Bar - Table 3", "area": "Pool" }
```
App tự điền điểm đón vào form đặt xe hoặc gọi dịch vụ → giảm sai sót vị trí.

---

## 6. TRỢ LÝ AI ĐA NGÔN NGỮ

### 6.1. Hỗ trợ 7 ngôn ngữ

| Mã | Ngôn ngữ | Thị trường |
|---|---|---|
| `en` | English | Mặc định quốc tế |
| `vi` | Tiếng Việt | Nội địa |
| `ko` | 한국어 | Hàn Quốc |
| `ja` | 日本語 | Nhật Bản |
| `zh` | 中文 (简体) | Trung Quốc |
| `fr` | Français | Châu Âu |
| `ru` | Русский | Đông Âu, Nga |

Mỗi ngôn ngữ có file `config/translations/lang.{code}.ts`. Preference lưu `localStorage` + cột `preferred_language` ở bảng guest.

### 6.2. Đa nhà cung cấp AI (Multi-provider)

Admin có thể chọn hoặc fallback qua nhiều provider:
- **Google Gemini** (mặc định, `@google/genai`, model Gemini 2.0 Flash).
- **OpenAI** (GPT-4o-mini, GPT-4o).
- **OpenRouter** (nhiều model mã nguồn mở).

Cấu hình lưu ở bảng `chatbot_config` (API key mã hóa, temperature, system prompt).

### 6.3. RAG — Retrieval Augmented Generation

Chatbot không đoán mò thông tin resort — nó **đọc** knowledge base:

```
Guest query ──► Embedding ──► pgvector similarity search ──► Top-K docs
                                                              │
                                                              ▼
                                                    Inject vào system prompt
                                                              │
                                                              ▼
                                                    Gemini/OpenAI trả lời
```

**Knowledge sources (Admin quản lý):**
- Upload PDF (auto-extract qua `pdf-parse`)
- Upload DOCX (qua `mammoth`)
- Import từ website URL (web scraping)
- Nhập Q&A thủ công

### 6.4. Voice Assistant

- **Web Speech API** nhận diện giọng nói realtime.
- Hỗ trợ mã ngôn ngữ: `vi-VN`, `en-US`, `ko-KR`, `ja-JP`, `zh-CN`, `fr-FR`, `ru-RU`.
- Silence detection: tự ngắt sau 2.5s yên lặng.
- Level meter: hiển thị mức âm lượng trực quan.
- Ví dụ lệnh lễ tân:
  - *"Gửi một xe đón khách ở Villa 305 đi Nhà hàng chính ngay bây giờ"*
  - → AI parse → Tạo Ride Request đầy đủ thông tin.

---

## 7. NỀN TẢNG ĐA THƯƠNG HIỆU (MULTI-TENANT)

### 7.1. Một codebase — nhiều resort

Mỗi resort là một bản ghi trong bảng `resort_ui_config`:

| Field | Ví dụ |
|---|---|
| `resort_name` | "Seaside Paradise" |
| `resort_full_name` | "Seaside Paradise Beach Resort & Spa" |
| `location_name` | "Da Nang, Vietnam" |
| `theme` | `tropical-blue` |
| `logo_url` | `/assets/resorts/seaside/logo.svg` |
| `favicon_url` | `/assets/resorts/seaside/favicon.ico` |
| `app_name` | "Seaside Concierge" |
| `app_id` | `com.seaside.concierge` |
| `guest_ui_config` | JSONB — custom màu, menu dịch vụ, promotions |
| `is_active` | Boolean — chỉ 1 resort active tại thời điểm |

### 7.2. Kích hoạt resort mới

> **⚠ Quy ước:** Thêm resort mới = `INSERT` vào `resort_ui_config`, **không** tạo file `config/<resort>.config.ts`.

```
POST /api/v1/resort-ui-config/{resortId}/activate
```

Frontend `LanguageContext` load config active khi boot → toàn app tự rebrand:
logo, màu, tên, favicon, tên trong PWA manifest.

### 7.3. Lợi ích kinh doanh
- Onboard resort mới trong **< 1 ngày** (setup DB + branding).
- Cùng đội dev bảo trì duy nhất một codebase.
- Report đa resort phục vụ chủ sở hữu chuỗi khách sạn.

---

## 8. BÁO CÁO & PHÂN TÍCH VẬN HÀNH

### 8.1. Dashboard theo vai trò

| Vai trò | Metric trọng tâm |
|---|---|
| Admin | Toàn bộ fleet, doanh thu dịch vụ, tỷ lệ hoàn thành, AI cost |
| Reception | Rides theo giờ, wait time TB, driver online |
| Supervisor | KPI vận hành, ngoại lệ (cancel rate, long wait) |
| Driver | Số chuyến, rating cá nhân, giờ online, thu nhập ước tính |

### 8.2. Các biểu đồ chuẩn

1. **Rides Over Time** — line chart, filter `today / 7days / month / custom`.
2. **Average Wait Time** — bar chart theo ngày/giờ.
3. **Driver Performance** — bảng xếp hạng: số chuyến, rating, hủy chuyến, giờ online.
4. **Fleet Status** — pie chart: active / idle / maintenance / offline.
5. **Service Demand Heatmap** — bản đồ nhiệt nhu cầu theo khung giờ.

### 8.3. Export & API
- Recharts hỗ trợ export SVG/PNG.
- Endpoint JSON `/api/v1/reports/*` có thể tích hợp BI (Metabase, Superset).

---

## 9. HỆ THỐNG THÔNG BÁO

### 9.1. Kênh thông báo

| Kênh | Công nghệ | Sử dụng khi |
|---|---|---|
| In-app toast | React state | Phản hồi tức thì sau action |
| Notification bell | DB bảng `notifications` | Lịch sử đọc/chưa đọc |
| Web Push | `web-push` SDK | Driver offline app, khách đóng tab |
| Email | Nodemailer SMTP | Xác nhận booking, extend stay, reset password |

### 9.2. Các sự kiện trigger

| Sự kiện | Người nhận |
|---|---|
| Ride Created | Driver online + Reception |
| Ride Accepted | Guest |
| Ride ARRIVING | Guest (kèm ETA) |
| Service Request mới | Staff bộ phận tương ứng |
| Extend Stay | Reception + Admin (in-app + email) |
| Hệ thống cảnh báo (GPS stale, no driver) | Reception + Supervisor |

---

## 10. PWA & TRẢI NGHIỆM DI ĐỘNG

### 10.1. PWA

- **Manifest:** `display: standalone`, icon 192/512 maskable.
- **Add to Home Screen** prompt chủ động (`PWAInstallPrompt`).
- **App shortcuts:** Buggy, Concierge — truy cập nhanh từ launcher.

### 10.2. Capacitor (native build)

```bash
npm run cap:sync          # Đồng bộ web → native
npm run build:android     # Build APK/AAB
npm run cap:open:android  # Mở Android Studio
```

Plugin sử dụng: Geolocation, Haptics, Keyboard, StatusBar, App lifecycle.

### 10.3. Thiết kế responsive-first

- Tailwind breakpoints: `sm / md / lg / xl`.
- Safe area cho máy có notch (`env(safe-area-inset-*)`).
- Mobile FAB cho action nhanh (đặt xe, chat).
- Bottom tab bar cố định trên Reception / Driver portal.

### 10.4. Offline resilience

- `NetworkStatusBanner` cảnh báo mất kết nối.
- Session & ngôn ngữ cache localStorage.
- Queue thao tác chờ retry (roadmap).

---

## 11. QUY ĐỊNH VẬN HÀNH CHUẨN (SOP)

### 11.1. Bảng quy định tổng

| Thông số | Quy định |
|:---|:---|
| Sức chứa buggy tối đa | 07 khách / xe — tự động Split Orders nếu vượt |
| Ngưỡng cảnh báo chờ | AI ưu tiên các yêu cầu chờ > 5 phút |
| Tần suất cập nhật GPS | 10–30 giây / lần |
| Ngưỡng GPS "stale" | > 3 phút không update → đánh dấu offline |
| Khách hủy chuyến | Chỉ hủy được trước khi tài xế nhấn "Đang đến" |
| Ca làm tài xế | 10 giờ tối đa / ca |
| Ngôn ngữ mặc định | Theo `preferred_language` của guest, fallback English |
| Retention dữ liệu ride | ≥ 12 tháng (phục vụ audit & BI) |

### 11.2. Xử lý tình huống ngoại lệ

| Tình huống | Hướng xử lý |
|---|---|
| Không tìm được tài xế trong 3 phút | Reception nhận cảnh báo → dispatch thủ công |
| Tài xế mất GPS giữa chuyến | Cảnh báo Supervisor, chuyển chuyến cho tài xế khác |
| Khách hủy sau khi tài xế đã đến | Vẫn tính chuyến (cho mục đích báo cáo), flag `CANCELLED_AT_PICKUP` |
| AI chatbot không biết trả lời | Chuyển sang chế độ live chat với Reception |
| Quá tải giờ cao điểm | Reception bật "Force Merge" + thông báo khách về thời gian chờ |

---

## 12. GIÁ TRỊ KINH DOANH & KPI

### 12.1. KPI đo lường thành công

| KPI | Mục tiêu |
|---|---|
| Thời gian chờ xe trung bình | < 3 phút |
| Tỷ lệ gán chuyến tự động (AI) | ≥ 90% |
| Tỷ lệ gộp chuyến vào giờ cao điểm | ≥ 25% |
| Điểm CSAT khách sau chuyến | ≥ 4.5 / 5 |
| Tỷ lệ yêu cầu dịch vụ hoàn thành đúng hạn | ≥ 95% |
| Số bộ đàm & cuộc gọi nội bộ | Giảm ≥ 60% sau 3 tháng |

### 12.2. ROI điển hình (số liệu tham khảo)

- **Tiết kiệm nhân sự tổng đài**: 1–2 FTE / resort.
- **Tăng utilization đội xe**: 30–40%.
- **Giảm khiếu nại ngôn ngữ**: ~70% nhờ AI đa ngôn ngữ.
- **Thu thập dữ liệu sở thích khách**: nền tảng cho upsell.

---

## 13. LỘ TRÌNH TRIỂN KHAI

### 13.1. Các giai đoạn chuẩn

| Pha | Thời lượng | Hạng mục |
|---|---|---|
| **1. Khảo sát** | 1–2 tuần | Audit quy trình hiện tại, điểm đau, đội xe, menu |
| **2. Cấu hình** | 1 tuần | Branding resort, import menu, geo-locations, user |
| **3. Training** | 1 tuần | Driver, Reception, Staff, Admin |
| **4. Pilot** | 2–4 tuần | Chạy song song với quy trình cũ, chỉnh tinh |
| **5. Go-live** | — | Chuyển hẳn sang hệ thống mới |
| **6. Hậu vận hành** | Liên tục | Báo cáo tháng, điều chỉnh AI, update knowledge base |

### 13.2. Yêu cầu hạ tầng

- PostgreSQL 12+ với extension `pgvector`.
- Node.js 18+ server.
- HTTPS (Let's Encrypt hoặc cert nội bộ).
- API key: Google Gemini hoặc OpenAI.
- SMTP server (tùy chọn, cho email).
- Domain riêng cho resort (ví dụ `concierge.resort.com`).

---

## 14. TỪ ĐIỂN THUẬT NGỮ

| Thuật ngữ | Giải thích ngắn |
|---|---|
| **PWA** | Progressive Web App — web app cài được như native |
| **Buggy** | Xe điện nội khu resort, ~7 chỗ |
| **Shuttle** | Dịch vụ xe đưa đón |
| **AI Dispatch** | Gán chuyến tự động bằng thuật toán |
| **Haversine** | Công thức tính khoảng cách giữa 2 tọa độ địa lý |
| **Pooled / Merged Ride** | Chuyến gộp 2 khách cùng lộ trình |
| **Chain Trip** | Giao chuyến tiếp theo cho tài xế vừa hoàn thành |
| **Split Order** | Tự động chia đơn khi khách > 7 người |
| **RAG** | Retrieval Augmented Generation — chatbot tham chiếu tài liệu |
| **pgvector** | Extension PostgreSQL lưu vector embedding |
| **Multi-tenant** | Một codebase phục vụ nhiều resort / thương hiệu |
| **White-label** | Tùy biến thương hiệu riêng cho từng khách hàng |
| **CSAT** | Customer Satisfaction Score |
| **FTE** | Full-Time Equivalent — quy đổi nhân sự toàn thời gian |
| **SOP** | Standard Operating Procedure |

---

## 15. PHỤ LỤC — GỢI Ý BỐ CỤC SLIDE

Dành cho Claude chat tạo slide trình bày (~20–25 slide):

| # | Slide | Nội dung chính | Nguồn trong tài liệu |
|---|---|---|---|
| 1 | Trang bìa | Tên platform + tagline + logo | — |
| 2 | Vấn đề | Bảng 4 vấn đề truyền thống | §1.2 |
| 3 | Giải pháp | Value proposition 1 câu | §1.3 |
| 4 | Một app — 6 vai trò | Ảnh minh họa 6 portal | §3 |
| 5 | Hành trình khách | Flow 6 bước đặt xe | §4.2 |
| 6 | AI Dispatch | Sơ đồ thuật toán + bảng yếu tố | §4.3 |
| 7 | Gộp chuyến | Before/after + % lợi ích | §4.4 |
| 8 | Portal tài xế | Screenshot + feature list | §4.5 |
| 9 | Trung tâm điều hành | Screenshot bản đồ + voice | §4.6 |
| 10 | Dịch vụ đa bộ phận | 7 loại dịch vụ (icons) | §5.1 |
| 11 | QR code điểm đón | Minh họa trải nghiệm | §5.4 |
| 12 | AI Chatbot 7 ngôn ngữ | Ảnh chat + flag icons | §6.1, §6.4 |
| 13 | RAG Knowledge Base | Sơ đồ flow | §6.3 |
| 14 | Multi-tenant | Một codebase → nhiều resort | §7 |
| 15 | Dashboard vận hành | Screenshot biểu đồ | §8.2 |
| 16 | Thông báo realtime | Bảng kênh + sự kiện | §9 |
| 17 | PWA + Mobile | Ảnh cài home screen + APK | §10 |
| 18 | SOP & quy định | Bảng quy định | §11.1 |
| 19 | KPI | 6 KPI chính | §12.1 |
| 20 | ROI | Số liệu tiết kiệm | §12.2 |
| 21 | Lộ trình | Timeline 6 pha | §13.1 |
| 22 | Kiến trúc kỹ thuật | Sơ đồ 3 tầng | §2.1 |
| 23 | Stack công nghệ | Logo grid | §2.2 |
| 24 | Bảo mật & vận hành | HTTPS, JWT, rate limit, audit log | §2 + §11 |
| 25 | Kết luận + liên hệ | CTA | — |

### Gợi ý prompt cho Claude chat:
> *"Dựa trên file `INTERCONTINENTAL_DIGITAL_CONCIERGE_DOCUMENT.md`, tạo slide trình bày 20 trang theo bố cục gợi ý ở §15. Phong cách: hiện đại, tối giản, tông xanh navy + vàng đồng, nhiều biểu tượng Lucide, mỗi slide ≤ 30 từ, dùng bullet ngắn."*

---

© **Digital Concierge Platform** — Tài liệu sản phẩm nội bộ, phiên bản 3.0.
