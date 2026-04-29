# Tách FE Driver + Guest thành source độc lập (`buggy-demo`)

**Ngày:** 2026-04-29
**Trạng thái:** Design — chưa implement

## Mục tiêu

Tách phần frontend của module **Driver** và **Guest** từ monorepo `buggy_app` thành một source code độc lập (`buggy-demo`) để bàn giao cho bên thứ ba. Source mới phải:

- **Chạy độc lập** — `npm install && npm run mock && npm run dev` là lên ngay
- **Không phụ thuộc backend gốc** — đi kèm mock Express server in-memory
- **Không lộ thông tin khách hàng thật** (InterContinental Danang Sun Peninsula Resort)
- **Không lộ logic admin/staff/reception/supervisor** — strip toàn bộ

## Quyết định cốt lõi

| Mục | Quyết định |
|---|---|
| Backend | Mock Express server in-memory + JSON seed |
| Scope guest | Toàn bộ feature: Buggy, Concierge Chat AI, Service Request (Dining/Spa/Pool/Butler), Events, Active Orders, Account, Notifications |
| Scope driver | Toàn bộ Driver Portal + sub-components |
| AI (Gemini) | **Hybrid** — mock mặc định, dùng AI thật nếu có `VITE_GEMINI_API_KEY` |
| Branding | Strip xuống "Demo Resort" generic, đổi logo/text/hình. Không nhắc tên InterContinental |
| Login | Giữ full login form. Hint demo accounts hiển thị nhỏ trên màn login |
| i18n | Chỉ giữ Vietnamese + English. Bỏ Korean/Japanese/Chinese/French/Russian |
| PWA | Giữ (manifest + service worker) |
| Capacitor / Android | Bỏ — không cần native build cho handoff |
| Approach tách | **Copy & Strip** — clone repo, xóa code không liên quan, viết mock layer |

## Cấu trúc source mới

```
buggy-demo/
├── README.md                    # Setup + demo accounts + troubleshooting
├── package.json                 # Strip dependencies không cần (capacitor, pg, openai, web-push, ...)
├── vite.config.ts               # Bỏ admin-shell chunk, giữ driver-module + vendor-react/ai/ui
├── tsconfig.json
├── index.html, index.tsx, manifest.json, icons
├── App.tsx                      # XÓA routes /admin, /staff, /reception, /supervisor, /in25ad
├── types.ts, constants.ts       # Giữ (constants có MOCK_LOCATIONS, MOCK_USERS, ...)
├── pages/
│   ├── GuestLoginPage.tsx       # Giữ + thêm hint demo
│   └── DriverLoginPage.tsx      # Giữ + thêm hint demo
│   # XÓA: AdminLoginPage, StaffLoginPage, ReceptionLoginPage, SupervisorLoginPage, CollectionLoginPage
├── components/
│   ├── driver/                  # Giữ NGUYÊN cả folder (gồm hooks/, utils/)
│   ├── guest/                   # Giữ NGUYÊN cả folder (BuggyRequest, ServiceRequest, shared)
│   ├── chat/                    # Giữ nếu Concierge dùng
│   ├── DriverPortal.tsx
│   ├── ConciergeChat.tsx
│   ├── GuestAccount.tsx
│   ├── GuestTrackingMap.tsx
│   ├── ActiveOrders.tsx
│   ├── EventsList.tsx
│   ├── NotificationBell.tsx
│   ├── NotificationToast.tsx
│   ├── BuggyBookingStepper.tsx
│   ├── BuggyNotificationBell.tsx
│   ├── LocationDetectionModal.tsx
│   ├── LocationPickerModal.tsx
│   ├── GpsBlockedScreen.tsx
│   ├── PullToRefresh.tsx
│   ├── PWAInstallPrompt.tsx
│   ├── NetworkStatusBanner.tsx
│   ├── NoInternetScreen.tsx
│   ├── UpdateBanner.tsx
│   ├── Loading.tsx, Toast.tsx, Skeleton.tsx, ErrorBoundary.tsx
│   └── GuestAssetIcon.tsx
│   # XÓA: admin/, staff/, supervisor/, ReceptionPortal*, HotelReview, ServiceChat, DataLoader, ProfileCard
├── hooks/                       # Giữ buggy/driver/guest hooks
│   # XÓA: useAdminCRUD, useAdminData, useFleetManagement (nếu chỉ admin dùng), useDriverSSE (tuỳ — driver có dùng)
│   # KIỂM TRA từng file: grep usage trong components còn lại
├── contexts/
│   ├── BuggyStatusContext.tsx
│   └── LanguageContext.tsx
│   # XÓA: SuperAdminContext.tsx
├── services/
│   ├── apiClient.ts             # Đổi baseURL đọc từ VITE_API_URL (default http://localhost:8008/api/v1)
│   ├── dataService.ts           # Giữ — strip các function chỉ admin/staff dùng
│   ├── authService.ts
│   ├── locationService.ts
│   ├── mergeRideService.ts
│   ├── geminiService.ts         # Wrap: nếu không có VITE_GEMINI_API_KEY → return mock response
│   ├── voiceParsingService.ts
│   ├── conversationStateService.ts
│   ├── ride/
│   └── gemini/
├── config/
│   ├── demo.config.ts           # MỚI — generic Demo Resort, thay intercontinental.config.ts
│   ├── resort.config.ts         # Strip default → demo.config.ts
│   ├── guestUi.ts, guestUi.types.ts, lucideRegistry.ts
│   └── translations/
│       ├── lang.en.ts
│       └── lang.vi.ts
│       # XÓA: lang.ko, lang.ja, lang.zh, lang.fr, lang.ru
├── utils/                       # Giữ NGUYÊN (pure logic, không phụ thuộc role)
├── public/                      # Đổi logo, hero image sang generic
└── mock-server/                 # MỚI — Express in-memory
    ├── server.js                # ~150 dòng, port 8008
    ├── seed.js                  # Pre-seed: 1 guest (room 101 Smith), 1 driver (mike/123), 5 locations, menu, events
    ├── state.js                 # In-memory Maps/Arrays
    └── routes/
        ├── auth.js              # POST /auth/login (guest by room+lastname, driver by username+password)
        ├── rideRequests.js      # POST/GET/PATCH ride flow + state machine giả lập
        ├── drivers.js           # GPS update, status, list
        ├── locations.js
        ├── menu.js
        ├── events.js
        ├── notifications.js
        ├── chat.js              # Driver-guest chat messages
        ├── chatbot.js           # Mock hoặc proxy Gemini nếu có key
        └── promotions.js
```

## Mock backend — chi tiết

**Tech:** Node + Express 4 + nodemon (dev). Không cần DB.

**State management:** In-memory `Map` cho từng entity (rides, drivers, messages, notifications). Reset khi restart.

**State machine giả lập cho ride:**
```
Guest tạo ride → SEARCHING
  └─ Sau 3s tự ASSIGN cho driver demo → ASSIGNED
      └─ Driver bấm Arrive trong UI → ARRIVING
          └─ Driver bấm Pickup → ON_TRIP
              └─ Driver bấm Drop-off → COMPLETED
```

Hoặc driver có thể tự accept ngay khi thấy SEARCHING request (giống production flow).

**GPS giả lập:** Driver position cập nhật mỗi 2s, di chuyển theo đường thẳng giữa 2 điểm. Frontend poll như bình thường.

**Notification:** Mock Web Push không khả thi → frontend nhận notification qua polling (đã có sẵn cơ chế trong `NotificationBell.tsx`). Tắt phần register service worker push subscription.

**Endpoint coverage (priority):**

Tier 1 — bắt buộc:
- `/auth/login`
- `/users/room/:roomNumber`, `/users/me`
- `/ride-requests` (POST/GET/PATCH/DELETE)
- `/ride-requests/:id`
- `/locations`
- `/drivers`, `/drivers/:id/location`

Tier 2 — cần cho service request:
- `/menu-items?type=DINING|SPA|POOL|BUTLER`
- `/service-requests` (POST/GET/PATCH)
- `/promotions`
- `/resort-events`

Tier 3 — chat:
- `/chat-messages?rideId=:id`
- `/notifications`
- `/chatbot/message` (mock or proxy Gemini)

## Demo accounts

```
Guest    → Room: 101, Last name: Smith
Driver   → Username: mike, Password: 123
```

Hiển thị nhỏ trên login pages dạng:
> Demo accounts: Guest 101/Smith • Driver mike/123

## Setup flow cho người nhận

```bash
git clone <repo>
cd buggy-demo
npm install
npm run mock         # Terminal 1
npm run dev          # Terminal 2
# Open http://localhost:8007
```

Optional `.env`:
```
VITE_API_URL=http://localhost:8008/api/v1   # default
VITE_GEMINI_API_KEY=                         # để trống → mock chatbot
```

## Branding strip checklist

- `config/intercontinental.config.ts` → đổi tên + nội dung thành `config/demo.config.ts`
- `config/resort.config.ts` `getDefaultResortConfig()` → trỏ về demo config
- `config/translations/lang.en.ts` + `lang.vi.ts` — search/replace "InterContinental" / "Furama" / "Sun Peninsula" → "Demo Resort"
- `index.html` `<title>` + meta
- `manifest.json` `name`, `short_name`
- `public/` — thay logo, hero image, icons sang generic (có thể dùng resort photo placeholder)
- `package.json` `name` → `buggy-demo`

## i18n strip

- Xóa file `lang.ko.ts`, `lang.ja.ts`, `lang.zh.ts`, `lang.fr.ts`, `lang.ru.ts`
- `LanguageContext.tsx` — chỉ load 2 ngôn ngữ, default `'vi'`, fallback `'en'`
- Strip phần language switcher cho phép chọn ngôn ngữ khác (dropdown)

## Risks & mitigation

| Risk | Mitigation |
|---|---|
| `dataService.ts` có function admin/staff trộn lẫn | Sau khi strip, build `tsc --noEmit` để bắt unused exports; manual review |
| Hook implicit gọi role admin (vd: `useFleetManagement`) | Grep usage; nếu chỉ admin dùng → xóa; nếu chỉ driver dùng → giữ |
| Mock server chưa cover hết endpoint thật | Run app, mở DevTools Network, log `404` → bổ sung từng endpoint |
| Branding sót trong i18n keys | grep `intercontinental\|sun.peninsula\|furama` (case-insensitive) toàn repo |
| GPS permission/Service Worker fail trong dev | Mock `navigator.geolocation` trong dev mode để demo không cần permission thật |
| Web Push subscription fail | Skip register push, fallback về polling |

## Tiêu chí hoàn thành

- [ ] `npm install` clean, không error
- [ ] `npm run mock` start Express ở port 8008, log "ready"
- [ ] `npm run dev` start Vite ở port 8007, không error console
- [ ] Login guest 101/Smith → vào Home page
- [ ] Login driver mike/123 → vào Driver Portal
- [ ] Guest tạo ride → driver thấy request → accept → flow chạy đến COMPLETED
- [ ] Concierge Chat trả response (mock hoặc real nếu có key)
- [ ] Service Request (Dining) tạo được order
- [ ] Đổi ngôn ngữ vi ↔ en hoạt động
- [ ] `tsc --noEmit` pass, không error
- [ ] Không grep ra "InterContinental" / "Furama" trong source
- [ ] README có hướng dẫn rõ ràng + screenshot

## Effort estimate

~6-8 giờ:
- Copy + strip files: 2h
- Mock server skeleton + Tier 1 endpoints: 3h
- Tier 2 + Tier 3 endpoints: 2h
- Branding strip + i18n strip: 1h
- README + smoke test + bug fix: 1-2h

## Out of scope

- Push notification thật (Web Push VAPID) — fallback polling
- Real-time SSE/WebSocket — dùng polling như production
- Capacitor Android build
- Persistent storage cho mock backend (data reset khi restart)
- CI/CD setup cho người nhận
- Translate documentation tiếng Anh đầy đủ — README có thể song ngữ vi/en cơ bản
