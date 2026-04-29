# Extract Driver+Guest FE Source Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tạo source code độc lập `buggy-demo` chứa FE driver + guest, kèm mock Express backend, branding generic, để bàn giao bên thứ ba có thể `npm install && npm run mock && npm run dev` chạy ngay.

**Architecture:** Copy & Strip approach — clone toàn bộ `buggy_app`, xóa code admin/staff/reception/supervisor, viết mock Express server in-memory thay backend gốc, strip i18n xuống 2 ngôn ngữ, đổi branding sang generic. AI hybrid: mock mặc định, dùng Gemini thật nếu user có API key.

**Tech Stack:** React 19 + TypeScript + Vite (giữ nguyên FE), Express 4 + Node 18+ (mock backend), TailwindCSS, Lucide icons, react-router-dom 7.

**Source root mới:** `/Users/bcmac/Desktop/projects/buggy-demo` (song song với `buggy_app`)

**Spec gốc:** `docs/superpowers/specs/2026-04-29-extract-driver-guest-source-design.md`

---

## File Structure Overview

**Tạo mới (`buggy-demo/`):**
- `mock-server/server.js` — Express entry (~150 dòng)
- `mock-server/state.js` — in-memory Maps cho rides/drivers/messages/etc
- `mock-server/seed.js` — pre-seed demo accounts + locations + menu
- `mock-server/routes/auth.js` — POST /auth/login
- `mock-server/routes/rideRequests.js` — CRUD ride flow + state machine giả lập
- `mock-server/routes/drivers.js` — list, GPS, status
- `mock-server/routes/locations.js`
- `mock-server/routes/menuItems.js`
- `mock-server/routes/serviceRequests.js`
- `mock-server/routes/promotions.js`
- `mock-server/routes/events.js`
- `mock-server/routes/chatMessages.js`
- `mock-server/routes/notifications.js`
- `mock-server/routes/chatbot.js` — mock or proxy Gemini
- `mock-server/routes/users.js` — `/users/room/:roomNumber`, `/users/me`
- `mock-server/routes/resortUiConfig.js` — return demo config
- `config/demo.config.ts` — generic Demo Resort config
- `services/geminiServiceMock.ts` — mock layer cho chatbot
- `README.md` — setup guide
- `.env.example`

**Modify:**
- `App.tsx` — xóa routes admin/staff/reception/supervisor + lazy imports
- `index.tsx` — strip imports không cần
- `package.json` — strip deps, đổi name, thêm `mock` script
- `vite.config.ts` — bỏ admin chunk, thêm proxy tới mock server
- `pages/GuestLoginPage.tsx`, `pages/DriverLoginPage.tsx` — thêm hint demo
- `services/apiClient.ts` — đổi default API base URL
- `services/dataService.ts` — strip functions admin/staff dùng
- `services/geminiService.ts` — wrap hybrid (mock or real)
- `contexts/LanguageContext.tsx` — strip 5 ngôn ngữ
- `config/translations/default.ts` — chỉ import en + vi
- `config/resort.config.ts` — đổi getDefaultResortConfig về demo
- `index.html` — đổi title, meta
- `manifest.json` — đổi name

**Delete:**
- `pages/{AdminLoginPage,StaffLoginPage,ReceptionLoginPage,SupervisorLoginPage,CollectionLoginPage}.tsx`
- `components/{admin,staff,supervisor}/`
- `components/ReceptionPortal.tsx`, `components/ReceptionPortal/`
- `components/HotelReview.tsx`, `components/ServiceChat.tsx`, `components/DataLoader.tsx`, `components/ProfileCard.tsx`
- `components/GpsBlockedScreen.tsx` — KEEP (driver dùng)
- `contexts/SuperAdminContext.tsx`
- `hooks/useAdminCRUD.ts`, `hooks/useAdminData.ts`
- `services/ride/rideExportService.ts`, `services/ride/rideReportService.ts` (admin reports)
- `services/gemini/adminParser.ts`, `services/gemini/adminParserSchemas.ts` (admin voice)
- `config/translations/{lang.ko,lang.ja,lang.zh,lang.fr,lang.ru,intercontinental,intercontinental.example}.ts`
- `config/intercontinental.config.ts`, `config/furama.config.ts`
- `api/` — toàn bộ backend gốc
- `migrations/`, `scripts/`, `certs/`
- `capacitor.config.ts`, `capacitor.config.json`, `android/` (nếu có)
- Driver screenshot files: `driver-*.png` ở root

---

## Task 1: Bootstrap source skeleton

**Files:**
- Create: `/Users/bcmac/Desktop/projects/buggy-demo/` (toàn bộ)

- [ ] **Step 1: Copy buggy_app sang buggy-demo**

```bash
cd /Users/bcmac/Desktop/projects
cp -R buggy_app buggy-demo
cd buggy-demo
rm -rf .git node_modules dist
```

Expected: thư mục `buggy-demo` xuất hiện, `.git`/`node_modules`/`dist` đã xóa.

- [ ] **Step 2: Init git mới**

```bash
git init
git add .
git commit -m "chore: initial copy from buggy_app"
```

Expected: commit đầu tiên thành công.

- [ ] **Step 3: Xóa file native + screenshots không cần**

```bash
rm -rf api migrations scripts certs android
rm -f capacitor.config.ts capacitor.config.json
rm -f driver-*.png
rm -f run_sql_updates.js server.js
rm -f INTERCONTINENTAL_DIGITAL_CONCIERGE_DOCUMENT.md CHANGELOG.md
```

Expected: không còn files/folders trên.

- [ ] **Step 4: Verify còn cấu trúc cần thiết**

```bash
ls
```

Expected output bao gồm: `App.tsx`, `index.tsx`, `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`, `components/`, `pages/`, `services/`, `hooks/`, `contexts/`, `config/`, `utils/`, `public/`, `manifest.json`.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: remove backend, native, and unrelated assets"
```

---

## Task 2: Strip admin/staff/reception/supervisor pages and components

**Files:**
- Delete: `pages/{AdminLoginPage,StaffLoginPage,ReceptionLoginPage,SupervisorLoginPage,CollectionLoginPage}.tsx`
- Delete: `components/{admin,staff,supervisor,ReceptionPortal,chat}/` và các file root tương tự
- Modify: `App.tsx`

- [ ] **Step 1: Xóa login pages không phải guest/driver**

```bash
rm -f pages/AdminLoginPage.tsx pages/StaffLoginPage.tsx pages/ReceptionLoginPage.tsx pages/SupervisorLoginPage.tsx pages/CollectionLoginPage.tsx
```

Expected: chỉ còn `pages/GuestLoginPage.tsx` và `pages/DriverLoginPage.tsx`.

- [ ] **Step 2: Xóa thư mục components admin/staff/supervisor**

```bash
rm -rf components/admin components/staff components/supervisor
rm -rf components/ReceptionPortal
rm -f components/ReceptionPortal.tsx
rm -f components/HotelReview.tsx components/ServiceChat.tsx components/DataLoader.tsx components/ProfileCard.tsx
```

Expected: các thư mục/file đã xóa.

- [ ] **Step 3: Rewrite App.tsx — strip admin/staff/reception/supervisor routes và lazy imports**

Mở `App.tsx`, thay block lazy imports (line 21-40 vùng admin) và Routes phần admin/staff/reception/supervisor. Code mới như sau (giữ nguyên các phần guest/driver, chỉ XÓA các dòng admin):

Tìm và xóa các dòng lazy import sau:
```typescript
const AdminShell = lazy(() => import('./components/admin/AdminShell').then(m => ({ default: m.AdminShell })));
import { AdminRouteGuard } from './components/admin/AdminRouteGuard';
const LocationsTab = lazy(() => import('./components/admin/tabs/Locations/LocationsTab').then(m => ({ default: m.LocationsTab })));
const MenuTab = lazy(() => import('./components/admin/tabs/Menu/MenuTab').then(m => ({ default: m.MenuTab })));
const EventsTab = lazy(() => import('./components/admin/tabs/Events/EventsTab').then(m => ({ default: m.EventsTab })));
const PromosTab = lazy(() => import('./components/admin/tabs/Promos/PromosTab').then(m => ({ default: m.PromosTab })));
const UsersTab = lazy(() => import('./components/admin/tabs/Users/UsersTab').then(m => ({ default: m.UsersTab })));
const GuestsTab = lazy(() => import('./components/admin/tabs/Guests/GuestsTab').then(m => ({ default: m.GuestsTab })));
const RoomsTab = lazy(() => import('./components/admin/tabs/Rooms/RoomsTab').then(m => ({ default: m.RoomsTab })));
const HistoryTab = lazy(() => import('./components/admin/tabs/History/HistoryTab').then(m => ({ default: m.HistoryTab })));
const FleetTab = lazy(() => import('./components/admin/tabs/Fleet/FleetTab').then(m => ({ default: m.FleetTab })));
const VehiclesTab = lazy(() => import('./components/admin/tabs/Vehicles/VehiclesTab').then(m => ({ default: m.VehiclesTab })));
const ResortUiTab = lazy(() => import('./components/admin/tabs/ResortUi/ResortUiTab').then(m => ({ default: m.ResortUiTab })));
const ChatbotModule = lazy(() => import('./components/admin/tabs/Chatbot').then(m => ({ default: m.ChatbotModule })));
const StaffPortal = lazy(() => import('./components/staff').then(m => ({ default: m.StaffPortal })));
const ReceptionPortal = lazy(() => import('./components/ReceptionPortal'));
const SupervisorShell = lazy(() => import('./components/supervisor').then(m => ({ default: m.SupervisorShell })));
import AdminLoginPage from './pages/AdminLoginPage';
import StaffLoginPage from './pages/StaffLoginPage';
import ReceptionLoginPage from './pages/ReceptionLoginPage';
import SupervisorLoginPage from './pages/SupervisorLoginPage';
import CollectionLoginPage from './pages/CollectionLoginPage';
```

- [ ] **Step 4: Xóa các Wrapper components AdminDashboardWrapper, StaffDashboardWrapper, ReceptionDashboardWrapper trong App.tsx**

Tìm và xóa block `const AdminDashboardWrapper`, `const StaffDashboardWrapper`, `const ReceptionDashboardWrapper` (khoảng 90 dòng).

- [ ] **Step 5: Strip Routes block trong App.tsx**

Tìm và xóa các `<Route path="/admin">`, `<Route path="/supervisor">`, `<Route path="/staff">`, `<Route path="/reception">`, `<Route path="/in25ad/login">`, các nested admin routes (locations/menu/events/...). Giữ lại:
- `<Route path="/login">` (Guest)
- `<Route path="/driver/login">` (Driver)
- `<Route path="/driver">` (Driver portal)
- `<Route path="/" >` (Guest home)
- `<Route path="*">` redirect

- [ ] **Step 6: Strip handleLogout switch trong App.tsx**

Trong function `handleLogout`, giữ lại 2 case:
```typescript
switch (userRole) {
  case UserRole.DRIVER:
    navigate('/driver/login');
    break;
  default:
    navigate('/');
    break;
}
```

Xóa các case ADMIN, STAFF, RECEPTION, SUPERVISOR.

- [ ] **Step 7: Strip useEffect redirect dựa theo role**

Trong useEffect ở line ~171, giữ lại 2 case DRIVER và default:
```typescript
switch (user.role) {
  case UserRole.DRIVER:
    navigate('/driver', { replace: true });
    break;
  default:
    navigate('/', { replace: true });
    break;
}
```

- [ ] **Step 8: Run typecheck**

```bash
cd /Users/bcmac/Desktop/projects/buggy-demo
npx tsc --noEmit 2>&1 | head -30
```

Expected: errors về missing imports trong các file khác (sẽ fix trong task tiếp). Quan trọng: `App.tsx` không còn report missing admin/staff/reception modules.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: strip admin/staff/reception/supervisor from App and pages"
```

---

## Task 3: Strip admin/staff hooks, contexts, services

**Files:**
- Delete: `contexts/SuperAdminContext.tsx`
- Delete: `hooks/useAdminCRUD.ts`, `hooks/useAdminData.ts`
- Delete: `services/ride/rideExportService.ts`, `services/ride/rideReportService.ts`
- Delete: `services/gemini/adminParser.ts`, `services/gemini/adminParserSchemas.ts`
- Modify: `services/dataService.ts`, `services/ride/index.ts`, `services/gemini/index.ts`

- [ ] **Step 1: Xóa context và admin hooks**

```bash
rm -f contexts/SuperAdminContext.tsx
rm -f hooks/useAdminCRUD.ts hooks/useAdminData.ts
```

- [ ] **Step 2: Xóa admin-only services**

```bash
rm -f services/ride/rideExportService.ts services/ride/rideReportService.ts
rm -f services/gemini/adminParser.ts services/gemini/adminParserSchemas.ts
```

- [ ] **Step 3: Sửa services/ride/index.ts — xóa export admin services**

Mở file, tìm các dòng `export * from './rideExportService'` và `export * from './rideReportService'` (hoặc named exports), xóa chúng. Giữ lại `rideTranslationService`.

- [ ] **Step 4: Sửa services/gemini/index.ts — xóa admin parser export**

Tìm và xóa các dòng export liên quan tới `adminParser`. Giữ `rideParser`, `chatSession`, `client`, `categorize`, `extractRoomNumber`, `findClosestLocation`, `mapsService`, `translateService`, `ttsService`, `liveSession`.

- [ ] **Step 5: Run typecheck — bắt errors trong dataService**

```bash
npx tsc --noEmit 2>&1 | grep -E "dataService|services/" | head -20
```

Note: `dataService.ts` có thể export functions chỉ admin dùng. Quy tắc: nếu một function được dùng bởi component đã xóa → cũng xóa. Cách check: grep usage trong files còn lại.

- [ ] **Step 6: Strip dataService — xóa functions không còn caller**

Sample các functions tiềm năng cần xóa (verify bằng grep):
```bash
grep -rn "exportRides\|getReportData\|adminCreate\|adminUpdate\|adminDelete\|fetchAllUsers\|deleteUser\|approveUser\|getStaffMetrics" --include="*.ts" --include="*.tsx" .
```

Nếu function chỉ xuất hiện trong `services/dataService.ts` (không có caller) → xóa export đó. Giữ lại tất cả functions có ít nhất 1 caller bên ngoài services/.

- [ ] **Step 7: Run typecheck full**

```bash
npx tsc --noEmit 2>&1 | tee /tmp/buggy-demo-tsc.log | head -40
wc -l /tmp/buggy-demo-tsc.log
```

Expected: số error giảm so với task 2. Còn errors: ghi nhận để fix ở task tiếp theo.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: strip admin services, hooks, contexts"
```

---

## Task 4: Strip dependencies và build config

**Files:**
- Modify: `package.json`, `vite.config.ts`, `index.html`, `manifest.json`, `tsconfig.json`

- [ ] **Step 1: Rewrite package.json**

Thay file `package.json` thành:

```json
{
  "name": "buggy-demo",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "cross-env NODE_ENV=development vite",
    "mock": "cross-env NODE_ENV=development node mock-server/server.js",
    "build": "cross-env NODE_ENV=production vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "test": "vitest",
    "test:run": "vitest run"
  },
  "dependencies": {
    "@google/genai": "^1.30.0",
    "cors": "^2.8.5",
    "dompurify": "^3.3.3",
    "dotenv": "^16.3.1",
    "express": "^4.18.2",
    "html5-qrcode": "^2.3.8",
    "lucide-react": "^0.555.0",
    "react": "^19.2.0",
    "react-dom": "^19.2.0",
    "react-router-dom": "^7.11.0"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/node": "^22.14.0",
    "@vitejs/plugin-react": "^5.0.0",
    "cross-env": "^10.1.0",
    "tsx": "^4.7.0",
    "typescript": "~5.8.2",
    "vite": "^6.2.0",
    "vitest": "^4.0.17"
  }
}
```

So sánh với cũ: bỏ `@capacitor/*`, `pg`, `web-push`, `multer`, `nodemailer`, `imapflow`, `mailparser`, `mammoth`, `pdf-parse`, `pino*`, `openai`, `xlsx`, `microsoft-cognitiveservices-speech-sdk`, `express-rate-limit`, `get-port`, `recharts` (chỉ admin Fleet charts dùng — đã verify bằng grep, đã xóa).

**Verification before this step:** đã xác nhận:
- `recharts` chỉ dùng trong `components/admin/tabs/Fleet/` (đã xóa ở Task 2)
- `microsoft-cognitiveservices-speech-sdk` không có import nào trong .ts/.tsx (driver TTS dùng Web Speech API hoặc Gemini TTS qua dynamic load)
- `pino*` không dùng — `utils/logger.js` chỉ dùng `console`

- [ ] **Step 2: Rewrite vite.config.ts**

Thay file thành:

```typescript
import path from 'path';
import { writeFileSync } from 'fs';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function versionPlugin(): Plugin {
  return {
    name: 'version-json',
    writeBundle(options) {
      const outDir = options.dir || 'dist';
      const version = {
        buildTime: Date.now(),
        hash: Math.random().toString(36).substring(2, 10),
      };
      writeFileSync(path.join(outDir, 'version.json'), JSON.stringify(version));
    },
  };
}

const MOCK_API_URL = process.env.VITE_API_URL || 'http://localhost:8008';

export default defineConfig(() => ({
  plugins: [react(), versionPlugin()],
  resolve: {
    alias: { '@': path.resolve(__dirname, '.') },
  },
  server: {
    port: 8007,
    proxy: {
      '/api': { target: MOCK_API_URL, changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      input: { main: './index.html' },
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) return 'vendor-react';
            if (id.includes('lucide-react')) return 'vendor-ui';
            if (id.includes('@google/genai')) return 'vendor-ai';
            return 'vendor';
          }
          if (id.includes('components/driver') || id.includes('driver/hooks')) return 'driver-module';
          if (id.includes('components/guest')) return 'guest-module';
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
}));
```

So sánh với cũ: bỏ `allowedHosts` (digital.horecfex.com), thêm `proxy` `/api` → mock server, bỏ admin chunk, thêm guest chunk.

- [ ] **Step 3: Sửa index.html**

Thay `<title>` và meta:

```html
<title>Demo Resort — Buggy & Concierge</title>
<meta name="description" content="Demo source for buggy dispatch and digital concierge PWA" />
```

- [ ] **Step 4: Sửa manifest.json**

Thay `name` và `short_name`:

```json
{
  "name": "Demo Resort Concierge",
  "short_name": "Demo Resort"
}
```

(Giữ icons, theme_color, background_color, display giữ nguyên.)

- [ ] **Step 5: Tạo .env.example**

Create `/Users/bcmac/Desktop/projects/buggy-demo/.env.example`:

```
# Mock backend URL (default proxy in vite.config)
VITE_API_URL=http://localhost:8008/api/v1

# Optional — nếu có Gemini API key thì chatbot dùng AI thật, ngược lại dùng mock
VITE_GEMINI_API_KEY=

# Mock server port
MOCK_PORT=8008
```

- [ ] **Step 6: npm install**

```bash
rm -f package-lock.json
npm install 2>&1 | tail -10
```

Expected: install thành công, có warning về peer deps là OK. Không có ERESOLVE error.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "chore: strip dependencies, update vite config and manifest"
```

---

## Task 5: Strip i18n xuống en + vi

**Files:**
- Delete: `config/translations/{lang.ko,lang.ja,lang.zh,lang.fr,lang.ru,intercontinental,intercontinental.example}.ts`
- Modify: `config/translations/default.ts`, `contexts/LanguageContext.tsx`

- [ ] **Step 1: Xóa 5 file ngôn ngữ + intercontinental override**

```bash
rm -f config/translations/lang.ko.ts config/translations/lang.ja.ts config/translations/lang.zh.ts config/translations/lang.fr.ts config/translations/lang.ru.ts
rm -f config/translations/intercontinental.ts config/translations/intercontinental.example.ts
```

- [ ] **Step 2: Sửa config/translations/default.ts — chỉ import en + vi**

Đầu file:
```typescript
import EN from './lang.en';
import VI from './lang.vi';
```

Tìm function trả về translations theo language. Nếu có switch/lookup cho ko/ja/zh/fr/ru → xóa các case. Default fallback về EN.

- [ ] **Step 3: Sửa contexts/LanguageContext.tsx — strip Language type và VALID_LANGS**

Thay 2 dòng:
```typescript
type Language = 'en' | 'vi' | 'ko' | 'ja' | 'zh' | 'fr' | 'ru';
const VALID_LANGS: Language[] = ['en', 'vi', 'ko', 'ja', 'zh', 'fr', 'ru'];
```

Thành:
```typescript
type Language = 'en' | 'vi';
const VALID_LANGS: Language[] = ['en', 'vi'];
```

- [ ] **Step 4: Strip language switcher UI**

```bash
grep -rn "ko\|ja\|zh.*language\|fr.*language\|ru.*language" --include="*.tsx" components/ pages/ | grep -v node_modules | head -20
```

Nếu có component cho phép user chọn ngôn ngữ ngoài en/vi (vd: dropdown với 7 options) → strip xuống 2 options. Common location: `components/guest/shared/LanguageSwitcher.tsx` hoặc trong `GuestAccount.tsx`.

- [ ] **Step 5: Sửa services/dataService.ts — strip LANGUAGE_NAME_TO_CODE**

Tìm object `LANGUAGE_NAME_TO_CODE` (line ~34), giữ chỉ english/vietnamese:

```typescript
const LANGUAGE_NAME_TO_CODE: Record<string, string> = {
  english: 'en',
  vietnamese: 'vi',
  vn: 'vi',
  gb: 'en', us: 'en', au: 'en',
};
```

Và `validCodes` array:
```typescript
const validCodes = ['en', 'vi'];
```

- [ ] **Step 6: Run typecheck**

```bash
npx tsc --noEmit 2>&1 | grep -i "language\|lang\." | head -20
```

Expected: không còn error về missing language file imports.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: strip i18n down to en+vi only"
```

---

## Task 6: Replace branding với Demo Resort generic

**Files:**
- Create: `config/demo.config.ts`
- Modify: `config/resort.config.ts`, `config/index.ts`
- Delete: `config/intercontinental.config.ts`, `config/furama.config.ts`
- Modify: `config/translations/lang.en.ts`, `lang.vi.ts`

- [ ] **Step 1: Tạo config/demo.config.ts**

```typescript
import type { ResortConfig } from './resort.config';

export const demoConfig: ResortConfig = {
  resortName: 'Demo Resort',
  resortFullName: 'Demo Resort Danang',
  location: 'Danang, Vietnam',
  coordinates: { lat: 16.0544, lng: 108.2022 },
  theme: {
    primaryColor: '#16a34a',
    accentColor: '#fbbf24',
  },
  logoPath: '/logo.png',
  faviconPath: '/logo.png',
  appId: 'demo-resort',
  appName: 'Demo Resort Concierge',
  guestUi: undefined as any,
  serviceMenu: undefined as any,
};

export default demoConfig;
```

Note: `guestUi` và `serviceMenu` để `undefined` — code đã có fallback merge. Nếu typecheck fail → cast `as any` (đã có).

- [ ] **Step 2: Sửa config/resort.config.ts — getDefaultResortConfig trả về demoConfig**

Tìm function `getDefaultResortConfig`. Thay return value sang:
```typescript
import { demoConfig } from './demo.config';
export function getDefaultResortConfig(): ResortConfig {
  return demoConfig;
}
```

Tìm function `loadResortConfig`. Thay async logic — return demoConfig:
```typescript
export async function loadResortConfig(): Promise<ResortConfig> {
  return demoConfig;
}
```

- [ ] **Step 3: Xóa file config branding cũ**

```bash
rm -f config/intercontinental.config.ts config/furama.config.ts
```

- [ ] **Step 4: Sửa config/index.ts**

Mở file, xóa các export liên quan tới `intercontinental`, `furama`. Thêm:
```typescript
export { demoConfig, default as defaultConfig } from './demo.config';
```

- [ ] **Step 5: Replace branding strings trong translations**

```bash
sed -i '' "s/InterContinental/Demo Resort/g" config/translations/lang.en.ts
sed -i '' "s/Sun Peninsula//g" config/translations/lang.en.ts
sed -i '' "s/Furama/Demo Resort/g" config/translations/lang.en.ts

sed -i '' "s/InterContinental/Demo Resort/g" config/translations/lang.vi.ts
sed -i '' "s/Sun Peninsula//g" config/translations/lang.vi.ts
sed -i '' "s/Furama/Demo Resort/g" config/translations/lang.vi.ts
```

- [ ] **Step 6: Verify không còn brand string**

```bash
grep -rni "intercontinental\|sun.peninsula\|furama" --include="*.ts" --include="*.tsx" --include="*.json" --include="*.html" . | grep -v node_modules | grep -v dist
```

Expected: empty hoặc chỉ còn comment cũ — fix manual.

- [ ] **Step 7: Replace logo và hero image (optional)**

Nếu `public/logo.png` là logo InterContinental — thay bằng generic placeholder. Tạo SVG đơn giản:

```bash
cat > public/logo.svg <<'EOF'
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#16a34a"/><text x="50" y="60" font-size="36" text-anchor="middle" fill="#fbbf24" font-family="sans-serif" font-weight="bold">DR</text></svg>
EOF
```

Cập nhật `config/demo.config.ts` `logoPath: '/logo.svg'`. Nếu hero photo cụ thể → thay bằng URL Unsplash placeholder hoặc xóa và để gradient.

- [ ] **Step 8: Run typecheck**

```bash
npx tsc --noEmit 2>&1 | head -30
```

Expected: typecheck pass hoặc còn error nhỏ về `guestUi`/`serviceMenu` nullability — fix bằng cast hoặc default object.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: replace InterContinental branding with generic Demo Resort"
```

---

## Task 7: Hybrid Gemini wrapper — mock mặc định, AI thật nếu có key

**Files:**
- Create: `services/geminiServiceMock.ts`
- Modify: `services/geminiService.ts`

- [ ] **Step 1: Tạo services/geminiServiceMock.ts**

```typescript
// Mock Gemini service — used when VITE_GEMINI_API_KEY is empty
// Returns canned responses to demo the chatbot flow without an API key

const MOCK_REPLIES_EN = [
  "Hello! I'm a demo concierge. The real AI is not configured — set VITE_GEMINI_API_KEY in your .env to enable it.",
  "I can help you with buggy bookings, dining, spa, pool, and event info — but right now I'm in demo mode with canned replies.",
  "Try asking the real AI by adding your Gemini API key.",
];

const MOCK_REPLIES_VI = [
  "Xin chào! Đây là chatbot demo. Để dùng AI thật, hãy đặt VITE_GEMINI_API_KEY trong file .env.",
  "Tôi có thể hỗ trợ đặt buggy, ăn uống, spa, hồ bơi và sự kiện — nhưng đang ở chế độ demo với câu trả lời cố định.",
  "Thêm Gemini API key để trải nghiệm AI đầy đủ.",
];

let counter = 0;

export async function mockChatReply(_message: string, language: string = 'en'): Promise<string> {
  await new Promise(r => setTimeout(r, 400)); // giả lập network delay
  const pool = language === 'vi' ? MOCK_REPLIES_VI : MOCK_REPLIES_EN;
  const reply = pool[counter % pool.length];
  counter++;
  return reply;
}

export function isGeminiConfigured(): boolean {
  const key = (import.meta as any).env?.VITE_GEMINI_API_KEY;
  return typeof key === 'string' && key.length > 0;
}
```

- [ ] **Step 2: Wrap services/geminiService.ts với hybrid logic**

Hiện tại `services/geminiService.ts` chỉ re-export. Thay nội dung:

```typescript
// Hybrid Gemini service — falls back to mock if no API key configured
import { isGeminiConfigured, mockChatReply } from './geminiServiceMock';

// Re-export everything from gemini/ for backward compat
export * from './gemini/index.js';

export { isGeminiConfigured, mockChatReply };

// Wrapper function used by ConciergeChat
export async function sendChatMessage(message: string, language: string = 'en'): Promise<string> {
  if (!isGeminiConfigured()) {
    return mockChatReply(message, language);
  }
  // Delegate to real Gemini service — import dynamically to avoid loading SDK if not needed
  const { chatSession } = await import('./gemini/chatSession');
  // chatSession exposes a function — adapt to its actual signature
  // If signature differs, this is the integration point to fix
  if (typeof (chatSession as any).sendMessage === 'function') {
    return (chatSession as any).sendMessage(message, { language });
  }
  return mockChatReply(message, language);
}
```

- [ ] **Step 3: Update ConciergeChat.tsx để dùng sendChatMessage**

```bash
grep -n "geminiService\|chatSession\|sendMessage" components/ConciergeChat.tsx | head -20
```

Nếu `ConciergeChat` đang gọi trực tiếp `chatSession.sendMessage` hoặc import từ `gemini/`, thay bằng:
```typescript
import { sendChatMessage } from '../services/geminiService';
// thay nơi gọi
const reply = await sendChatMessage(userInput, language);
```

Note: Nếu `ConciergeChat` có flow phức tạp (multi-turn streaming) → để nguyên, hybrid wrapper chỉ áp dụng cho path đơn giản. Implementation chi tiết do người làm task 7 quyết định khi đọc code hiện tại.

- [ ] **Step 4: Test build**

```bash
npx tsc --noEmit 2>&1 | grep -i "gemini\|chat" | head -10
npm run build 2>&1 | tail -20
```

Expected: build pass. Nếu fail vì `chatSession` export không match — sửa interface trong wrapper.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: hybrid Gemini service — mock fallback when no API key"
```

---

## Task 8: Mock backend skeleton — Express + state + auth

**Files:**
- Create: `mock-server/server.js`, `mock-server/state.js`, `mock-server/seed.js`, `mock-server/routes/auth.js`, `mock-server/routes/users.js`

- [ ] **Step 1: Tạo mock-server/state.js**

```javascript
// In-memory state for the mock backend. Reset on restart.

export const state = {
  users: new Map(),          // id -> User
  drivers: new Map(),        // id -> Driver (extends user info)
  rooms: new Map(),          // roomNumber -> Room
  locations: new Map(),      // id -> Location
  rideRequests: new Map(),   // id -> RideRequest
  serviceRequests: new Map(),// id -> ServiceRequest
  menuItems: [],             // array
  events: [],
  promotions: [],
  notifications: new Map(),  // userId -> array
  chatMessages: new Map(),   // rideId -> array
  driverPositions: new Map(),// driverId -> { lat, lng, updatedAt }
};

let _id = 1000;
export const nextId = () => ++_id;
```

- [ ] **Step 2: Tạo mock-server/seed.js**

```javascript
import { state, nextId } from './state.js';

export function seed() {
  // Demo guest
  const guestId = nextId();
  state.users.set(guestId, {
    id: guestId,
    role: 'GUEST',
    fullName: 'John Smith',
    lastName: 'Smith',
    roomNumber: '101',
    villaType: 'Ocean Suite',
    language: 'en',
    checkInDate: new Date(Date.now() - 86400000).toISOString(),
    checkOutDate: new Date(Date.now() + 7 * 86400000).toISOString(),
  });

  // Demo driver
  const driverId = nextId();
  const driver = {
    id: driverId,
    role: 'DRIVER',
    username: 'mike',
    password: '123', // plaintext for demo only
    fullName: 'Mike Driver',
    phone: '0900000001',
    status: 'OFFLINE',
    vehicleId: null,
  };
  state.users.set(driverId, driver);
  state.drivers.set(driverId, driver);
  state.driverPositions.set(driverId, { lat: 16.0544, lng: 108.2022, updatedAt: Date.now() });

  // Locations
  const locs = [
    { name: 'Lobby', lat: 16.0540, lng: 108.2020, type: 'lobby' },
    { name: 'Pool', lat: 16.0548, lng: 108.2025, type: 'amenity' },
    { name: 'Beach', lat: 16.0552, lng: 108.2030, type: 'amenity' },
    { name: 'Restaurant', lat: 16.0545, lng: 108.2018, type: 'dining' },
    { name: 'Spa', lat: 16.0550, lng: 108.2022, type: 'amenity' },
  ];
  for (const l of locs) {
    const id = nextId();
    state.locations.set(id, { id, ...l });
  }

  // Sample menu (DINING)
  state.menuItems = [
    { id: nextId(), name: 'Pho Bo', type: 'DINING', price: 12, imageUrl: '' },
    { id: nextId(), name: 'Banh Mi', type: 'DINING', price: 6, imageUrl: '' },
    { id: nextId(), name: 'Spa Massage 60min', type: 'SPA', price: 80, imageUrl: '' },
    { id: nextId(), name: 'Pool Cocktail', type: 'POOL', price: 9, imageUrl: '' },
  ];

  // Events
  state.events = [
    { id: nextId(), title: 'Beach BBQ Night', date: new Date(Date.now() + 86400000).toISOString(), location: 'Beach' },
    { id: nextId(), title: 'Yoga Sunrise', date: new Date(Date.now() + 2 * 86400000).toISOString(), location: 'Pool' },
  ];

  // Promotions
  state.promotions = [
    { id: nextId(), title: 'Welcome Offer 20% Spa', description: 'Save 20% on spa', discount: '20%', imageUrl: '' },
  ];

  return { guestId, driverId };
}
```

- [ ] **Step 3: Tạo mock-server/routes/auth.js**

```javascript
import { Router } from 'express';
import { state } from '../state.js';

export const authRouter = Router();

// Guest login: by roomNumber + lastName
// Driver login: by username + password
authRouter.post('/login', (req, res) => {
  const { roomNumber, lastName, username, password, role } = req.body || {};

  if (role === 'DRIVER' || username) {
    for (const u of state.users.values()) {
      if (u.role === 'DRIVER' && u.username === username && u.password === password) {
        const { password: _, ...safe } = u;
        return res.json({ user: safe, token: 'demo-token-' + u.id });
      }
    }
    return res.status(401).json({ error: 'Invalid driver credentials' });
  }

  // Guest path
  for (const u of state.users.values()) {
    if (u.role === 'GUEST' && String(u.roomNumber) === String(roomNumber) &&
        u.lastName?.toLowerCase() === String(lastName || '').toLowerCase()) {
      return res.json({ user: u, token: 'demo-token-' + u.id });
    }
  }
  return res.status(401).json({ error: 'Invalid guest credentials. Try room 101 / Smith.' });
});
```

- [ ] **Step 4: Tạo mock-server/routes/users.js**

```javascript
import { Router } from 'express';
import { state } from '../state.js';

export const usersRouter = Router();

usersRouter.get('/me', (req, res) => {
  const id = Number(req.headers['x-user-id']);
  const u = state.users.get(id);
  if (!u) return res.status(404).json({ error: 'Not found' });
  const { password: _, ...safe } = u;
  res.json(safe);
});

usersRouter.get('/room/:roomNumber', (req, res) => {
  for (const u of state.users.values()) {
    if (u.role === 'GUEST' && String(u.roomNumber) === String(req.params.roomNumber)) {
      return res.json(u);
    }
  }
  res.status(404).json({ error: 'Room not found' });
});

usersRouter.patch('/:id', (req, res) => {
  const id = Number(req.params.id);
  const u = state.users.get(id);
  if (!u) return res.status(404).json({ error: 'Not found' });
  Object.assign(u, req.body);
  res.json(u);
});
```

- [ ] **Step 5: Tạo mock-server/server.js**

```javascript
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { seed } from './seed.js';
import { authRouter } from './routes/auth.js';
import { usersRouter } from './routes/users.js';

const PORT = process.env.MOCK_PORT || 8008;
const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Request log
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Mount routes under /api/v1
const v1 = express.Router();
v1.use('/auth', authRouter);
v1.use('/users', usersRouter);
app.use('/api/v1', v1);

app.get('/health', (_req, res) => res.json({ ok: true }));

const seeds = seed();
app.listen(PORT, () => {
  console.log(`Mock backend listening on :${PORT}`);
  console.log(`Demo guest id: ${seeds.guestId} (room 101 Smith)`);
  console.log(`Demo driver id: ${seeds.driverId} (mike/123)`);
});
```

- [ ] **Step 6: Smoke test mock server**

Terminal 1:
```bash
npm run mock
```

Expected output: `Mock backend listening on :8008`, demo IDs printed.

Terminal 2:
```bash
curl -s http://localhost:8008/health
curl -s -X POST http://localhost:8008/api/v1/auth/login -H "Content-Type: application/json" -d '{"roomNumber":"101","lastName":"Smith"}'
curl -s -X POST http://localhost:8008/api/v1/auth/login -H "Content-Type: application/json" -d '{"role":"DRIVER","username":"mike","password":"123"}'
```

Expected: `{"ok":true}`, JSON với guest user, JSON với driver user.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: mock backend skeleton with auth and users routes"
```

---

## Task 9: Mock ride-requests + state machine + GPS sim

**Files:**
- Create: `mock-server/routes/rideRequests.js`, `mock-server/routes/drivers.js`, `mock-server/routes/locations.js`
- Modify: `mock-server/server.js`

- [ ] **Step 1: Tạo mock-server/routes/locations.js**

```javascript
import { Router } from 'express';
import { state } from '../state.js';

export const locationsRouter = Router();

locationsRouter.get('/', (_req, res) => {
  res.json([...state.locations.values()]);
});
```

- [ ] **Step 2: Tạo mock-server/routes/drivers.js**

```javascript
import { Router } from 'express';
import { state } from '../state.js';

export const driversRouter = Router();

driversRouter.get('/', (_req, res) => {
  const list = [...state.drivers.values()].map(d => {
    const { password: _, ...safe } = d;
    const pos = state.driverPositions.get(d.id);
    return { ...safe, position: pos };
  });
  res.json(list);
});

driversRouter.patch('/:id/location', (req, res) => {
  const id = Number(req.params.id);
  const { lat, lng } = req.body || {};
  if (!state.drivers.has(id)) return res.status(404).json({ error: 'Driver not found' });
  state.driverPositions.set(id, { lat, lng, updatedAt: Date.now() });
  res.json({ ok: true });
});

driversRouter.patch('/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const d = state.drivers.get(id);
  if (!d) return res.status(404).json({ error: 'Driver not found' });
  d.status = req.body?.status || d.status;
  res.json(d);
});
```

- [ ] **Step 3: Tạo mock-server/routes/rideRequests.js**

```javascript
import { Router } from 'express';
import { state, nextId } from '../state.js';

export const rideRequestsRouter = Router();

// Pick a free driver (any DRIVER user that's ONLINE or just exists for demo)
function pickDriver() {
  for (const d of state.drivers.values()) {
    if (d.status !== 'OFFLINE') return d;
  }
  return [...state.drivers.values()][0]; // fallback first driver
}

// Auto-progress state machine for demo: SEARCHING -> ASSIGNED in 3s
function scheduleAutoAssign(rideId) {
  setTimeout(() => {
    const ride = state.rideRequests.get(rideId);
    if (!ride || ride.status !== 'SEARCHING') return;
    const drv = pickDriver();
    if (!drv) return;
    ride.driverId = drv.id;
    ride.driverName = drv.fullName;
    ride.status = 'ASSIGNED';
    ride.assignedAt = Date.now();
  }, 3000);
}

rideRequestsRouter.post('/', (req, res) => {
  const id = nextId();
  const ride = {
    id,
    ...req.body,
    status: 'SEARCHING',
    createdAt: Date.now(),
    driverId: null,
    driverName: null,
  };
  state.rideRequests.set(id, ride);
  scheduleAutoAssign(id);
  res.status(201).json(ride);
});

rideRequestsRouter.get('/', (req, res) => {
  const list = [...state.rideRequests.values()];
  // simple filter by status if provided
  const status = req.query.status;
  res.json(status ? list.filter(r => r.status === status) : list);
});

rideRequestsRouter.get('/:id', (req, res) => {
  const r = state.rideRequests.get(Number(req.params.id));
  if (!r) return res.status(404).json({ error: 'Not found' });
  res.json(r);
});

rideRequestsRouter.get('/room/:roomNumber', (req, res) => {
  const list = [...state.rideRequests.values()].filter(
    r => String(r.roomNumber) === String(req.params.roomNumber)
  );
  res.json(list);
});

rideRequestsRouter.patch('/:id', (req, res) => {
  const r = state.rideRequests.get(Number(req.params.id));
  if (!r) return res.status(404).json({ error: 'Not found' });
  Object.assign(r, req.body);
  if (req.body.status === 'COMPLETED') r.completedAt = Date.now();
  res.json(r);
});

rideRequestsRouter.delete('/:id', (req, res) => {
  state.rideRequests.delete(Number(req.params.id));
  res.json({ ok: true });
});
```

- [ ] **Step 4: Wire vào mock-server/server.js**

Thêm imports và mount:
```javascript
import { rideRequestsRouter } from './routes/rideRequests.js';
import { driversRouter } from './routes/drivers.js';
import { locationsRouter } from './routes/locations.js';

// trong v1 router:
v1.use('/ride-requests', rideRequestsRouter);
v1.use('/drivers', driversRouter);
v1.use('/locations', locationsRouter);
```

- [ ] **Step 5: GPS straight-line simulation**

Thêm vào cuối `mock-server/server.js`:

```javascript
// Periodic GPS sim: nudge driver positions toward their assigned ride pickup
setInterval(() => {
  for (const ride of state.rideRequests.values()) {
    if (ride.status !== 'ASSIGNED' && ride.status !== 'ARRIVING' && ride.status !== 'ON_TRIP') continue;
    if (!ride.driverId) continue;
    const target = ride.status === 'ON_TRIP' && ride.dropoffLat
      ? { lat: ride.dropoffLat, lng: ride.dropoffLng }
      : { lat: ride.pickupLat, lng: ride.pickupLng };
    if (!target.lat) continue;
    const cur = state.driverPositions.get(ride.driverId);
    if (!cur) continue;
    const step = 0.00005; // small step
    const dLat = target.lat - cur.lat;
    const dLng = target.lng - cur.lng;
    const dist = Math.hypot(dLat, dLng);
    if (dist < step) {
      cur.lat = target.lat; cur.lng = target.lng;
    } else {
      cur.lat += (dLat / dist) * step;
      cur.lng += (dLng / dist) * step;
    }
    cur.updatedAt = Date.now();
  }
}, 2000);
```

- [ ] **Step 6: Test ride flow**

```bash
# Restart mock server (Ctrl+C in terminal 1, npm run mock again)
curl -s -X POST http://localhost:8008/api/v1/ride-requests -H "Content-Type: application/json" -d '{"roomNumber":"101","pickupLat":16.054,"pickupLng":108.2018,"dropoffLat":16.0552,"dropoffLng":108.203}' | head -c 200
sleep 4
curl -s http://localhost:8008/api/v1/ride-requests | head -c 300
```

Expected: ride created with status=SEARCHING, sau 3s status=ASSIGNED và có driverId.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: mock ride-requests, drivers, locations with state machine and GPS sim"
```

---

## Task 10: Mock service-requests + menu + events + promotions

**Files:**
- Create: `mock-server/routes/menuItems.js`, `mock-server/routes/serviceRequests.js`, `mock-server/routes/events.js`, `mock-server/routes/promotions.js`, `mock-server/routes/resortUiConfig.js`
- Modify: `mock-server/server.js`

- [ ] **Step 1: Tạo mock-server/routes/menuItems.js**

```javascript
import { Router } from 'express';
import { state } from '../state.js';

export const menuItemsRouter = Router();

menuItemsRouter.get('/', (req, res) => {
  const type = req.query.type;
  const list = type ? state.menuItems.filter(m => m.type === type) : state.menuItems;
  res.json(list);
});
```

- [ ] **Step 2: Tạo mock-server/routes/serviceRequests.js**

```javascript
import { Router } from 'express';
import { state, nextId } from '../state.js';

export const serviceRequestsRouter = Router();

serviceRequestsRouter.post('/', (req, res) => {
  const id = nextId();
  const sr = {
    id,
    ...req.body,
    status: 'PENDING',
    createdAt: Date.now(),
  };
  state.serviceRequests.set(id, sr);
  res.status(201).json(sr);
});

serviceRequestsRouter.get('/', (_req, res) => {
  res.json([...state.serviceRequests.values()]);
});

serviceRequestsRouter.get('/active/room/:roomNumber', (req, res) => {
  const list = [...state.serviceRequests.values()].filter(
    sr => String(sr.roomNumber) === String(req.params.roomNumber) &&
          ['PENDING', 'ACCEPTED', 'IN_PROGRESS'].includes(sr.status)
  );
  res.json(list);
});

serviceRequestsRouter.patch('/:id', (req, res) => {
  const sr = state.serviceRequests.get(Number(req.params.id));
  if (!sr) return res.status(404).json({ error: 'Not found' });
  Object.assign(sr, req.body);
  res.json(sr);
});
```

- [ ] **Step 3: Tạo mock-server/routes/events.js**

```javascript
import { Router } from 'express';
import { state } from '../state.js';
export const eventsRouter = Router();
eventsRouter.get('/', (_req, res) => res.json(state.events));
```

- [ ] **Step 4: Tạo mock-server/routes/promotions.js**

```javascript
import { Router } from 'express';
import { state } from '../state.js';
export const promotionsRouter = Router();
promotionsRouter.get('/', (_req, res) => res.json(state.promotions));
```

- [ ] **Step 5: Tạo mock-server/routes/resortUiConfig.js**

```javascript
import { Router } from 'express';
export const resortUiConfigRouter = Router();
resortUiConfigRouter.get('/active', (_req, res) => {
  // Frontend đã có fallback về getDefaultResortConfig() nếu API trả 404 hoặc null
  res.json(null);
});
```

- [ ] **Step 6: Wire vào server.js**

```javascript
import { menuItemsRouter } from './routes/menuItems.js';
import { serviceRequestsRouter } from './routes/serviceRequests.js';
import { eventsRouter } from './routes/events.js';
import { promotionsRouter } from './routes/promotions.js';
import { resortUiConfigRouter } from './routes/resortUiConfig.js';

v1.use('/menu-items', menuItemsRouter);
v1.use('/service-requests', serviceRequestsRouter);
v1.use('/resort-events', eventsRouter);
v1.use('/promotions', promotionsRouter);
v1.use('/resort-ui-config', resortUiConfigRouter);
```

- [ ] **Step 7: Smoke test**

```bash
# Restart mock server
curl -s http://localhost:8008/api/v1/menu-items?type=DINING
curl -s http://localhost:8008/api/v1/promotions
curl -s http://localhost:8008/api/v1/resort-events
```

Expected: arrays with seeded data.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: mock menu, service-requests, events, promotions"
```

---

## Task 11: Mock chat messages + notifications + chatbot

**Files:**
- Create: `mock-server/routes/chatMessages.js`, `mock-server/routes/notifications.js`, `mock-server/routes/chatbot.js`
- Modify: `mock-server/server.js`

- [ ] **Step 1: Tạo mock-server/routes/chatMessages.js**

```javascript
import { Router } from 'express';
import { state, nextId } from '../state.js';

export const chatMessagesRouter = Router();

chatMessagesRouter.get('/', (req, res) => {
  const rideId = Number(req.query.rideId);
  res.json(state.chatMessages.get(rideId) || []);
});

chatMessagesRouter.post('/', (req, res) => {
  const { rideId, sender, message } = req.body || {};
  const msg = { id: nextId(), rideId, sender, message, createdAt: Date.now() };
  const arr = state.chatMessages.get(rideId) || [];
  arr.push(msg);
  state.chatMessages.set(rideId, arr);
  res.status(201).json(msg);
});
```

- [ ] **Step 2: Tạo mock-server/routes/notifications.js**

```javascript
import { Router } from 'express';
import { state } from '../state.js';

export const notificationsRouter = Router();

notificationsRouter.get('/', (req, res) => {
  const userId = Number(req.headers['x-user-id']);
  res.json(state.notifications.get(userId) || []);
});

notificationsRouter.patch('/:id/read', (_req, res) => res.json({ ok: true }));

// Push subscription endpoint — return ok but don't actually subscribe
notificationsRouter.post('/subscribe', (_req, res) => res.json({ ok: true, mock: true }));
```

- [ ] **Step 3: Tạo mock-server/routes/chatbot.js**

```javascript
import { Router } from 'express';

export const chatbotRouter = Router();

const REPLIES = [
  "Welcome to Demo Resort! How can I help you?",
  "I can help with buggy bookings, dining, spa, pool, or events.",
  "This is the demo backend — for real AI replies, configure VITE_GEMINI_API_KEY on the frontend.",
];

let counter = 0;

chatbotRouter.post('/message', (req, res) => {
  const { message } = req.body || {};
  const reply = REPLIES[counter % REPLIES.length];
  counter++;
  res.json({ reply, echo: message });
});
```

- [ ] **Step 4: Wire vào server.js**

```javascript
import { chatMessagesRouter } from './routes/chatMessages.js';
import { notificationsRouter } from './routes/notifications.js';
import { chatbotRouter } from './routes/chatbot.js';

v1.use('/chat-messages', chatMessagesRouter);
v1.use('/notifications', notificationsRouter);
v1.use('/chatbot', chatbotRouter);
```

- [ ] **Step 5: Smoke test**

```bash
curl -s -X POST http://localhost:8008/api/v1/chatbot/message -H "Content-Type: application/json" -d '{"message":"hello"}'
curl -s -X POST http://localhost:8008/api/v1/chat-messages -H "Content-Type: application/json" -d '{"rideId":1234,"sender":"GUEST","message":"hi"}'
curl -s "http://localhost:8008/api/v1/chat-messages?rideId=1234"
```

Expected: chatbot reply, chat message created, list returns the message.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: mock chat-messages, notifications, chatbot endpoints"
```

---

## Task 12: API URL config + login UI hint + smoke run

**Files:**
- Modify: `services/apiClient.ts`, `pages/GuestLoginPage.tsx`, `pages/DriverLoginPage.tsx`

- [ ] **Step 1: Cập nhật apiClient default base URL**

Mở `services/apiClient.ts`. Tìm dòng:
```typescript
let API_BASE_URL = (import.meta as any).env?.VITE_API_URL || '/api/v1';
```

Đổi thành:
```typescript
let API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:8008/api/v1';
```

Note: vite proxy `/api` → mock server cũng work, nhưng explicit URL dễ debug hơn.

- [ ] **Step 2: Strip key `furama_user` thành `demo_user` (optional, brand cleanup)**

```bash
grep -rn "furama_user" --include="*.ts" --include="*.tsx" . | grep -v node_modules | wc -l
```

Nếu nhiều (>10) → giữ nguyên key (chỉ là localStorage key, không user-visible). Nếu muốn clean → search/replace.

Decision: GIỮ NGUYÊN `furama_user` để giảm risk break code. (Không user-visible.)

- [ ] **Step 3: Thêm hint demo trên GuestLoginPage**

Mở `pages/GuestLoginPage.tsx`. Tìm phần render form login. Trước hoặc sau button submit, thêm:

```tsx
<div className="mt-3 text-center text-xs text-gray-500 bg-yellow-50 border border-yellow-200 rounded-md py-2 px-3">
  <strong>Demo:</strong> Room <code>101</code> · Last name <code>Smith</code>
</div>
```

- [ ] **Step 4: Thêm hint demo trên DriverLoginPage**

Mở `pages/DriverLoginPage.tsx`. Tương tự:

```tsx
<div className="mt-3 text-center text-xs text-gray-500 bg-yellow-50 border border-yellow-200 rounded-md py-2 px-3">
  <strong>Demo:</strong> Username <code>mike</code> · Password <code>123</code>
</div>
```

- [ ] **Step 5: Run typecheck**

```bash
npx tsc --noEmit 2>&1 | head -20
```

Expected: pass hoặc errors nhỏ — fix trước khi commit.

- [ ] **Step 6: Smoke test full stack**

Terminal 1: `npm run mock`
Terminal 2: `npm run dev`

Mở `http://localhost:8007/login`:
- Login với 101 / Smith → redirect về `/`, thấy guest home
- Logout, vào `/driver/login`
- Login mike / 123 → vào driver portal
- Tạo ride từ guest → driver thấy assigned (sau ~3s)
- Chat từ guest sang driver → driver thấy message

Note bug list nếu có. Ở task tiếp sẽ fix.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: api default URL + login demo hints"
```

---

## Task 13: README + .gitignore + final cleanup

**Files:**
- Create: `README.md` (overwrite existing)
- Modify: `.gitignore`

- [ ] **Step 1: Overwrite README.md**

```markdown
# Buggy Demo — Driver + Guest Frontend

Demo standalone source for a luxury resort buggy dispatch + digital concierge PWA. Includes:

- React 19 + TypeScript + Vite frontend (Guest + Driver modules only)
- Mock Express backend (in-memory state, resets on restart)
- Optional Gemini AI integration for the concierge chatbot

## Quickstart

```bash
npm install
npm run mock   # Terminal 1 — Express mock backend on :8008
npm run dev    # Terminal 2 — Vite dev server on :8007
```

Open <http://localhost:8007>.

## Demo accounts

| Role   | Login                                |
|--------|--------------------------------------|
| Guest  | Room `101`, Last name `Smith`        |
| Driver | Username `mike`, Password `123`      |

## Optional: enable real Gemini AI

Copy `.env.example` to `.env` and set:

```
VITE_GEMINI_API_KEY=your_google_ai_studio_key
```

Without a key, the chatbot returns canned demo replies.

## Architecture

```
buggy-demo/
├── App.tsx, index.tsx, index.html        # FE entry
├── components/                            # UI (driver/, guest/, shared)
├── pages/                                 # Login pages
├── hooks/                                 # ~25 custom hooks
├── contexts/                              # Buggy status, language
├── services/                              # API client, data, gemini hybrid
├── config/                                # Demo resort config, translations (en+vi)
├── utils/                                 # Pure logic (GPS, AI assignment, etc)
└── mock-server/
    ├── server.js                          # Express entry, port 8008
    ├── state.js                           # In-memory Maps
    ├── seed.js                            # Demo data
    └── routes/                            # Auth, rides, drivers, menu, etc
```

## Features

**Guest module:**
- Buggy booking (pickup/dropoff, live driver tracking, chat)
- Service request (Dining, Spa, Pool, Butler)
- Events list, promotions, account
- Multilingual (EN + VI)
- Concierge chatbot

**Driver module:**
- Driver portal with ride queue, accept/arrive/pickup/drop-off flow
- Live GPS update, schedule view, history
- Voice announcements (TTS) for incoming rides

## Mock backend behavior

- Demo guest creates a ride → status `SEARCHING`
- After 3 seconds, server auto-assigns to driver `mike` → `ASSIGNED`
- Driver can manually move through `ARRIVING` → `ON_TRIP` → `COMPLETED` via the portal UI
- Driver position simulated as straight-line movement toward target every 2 seconds

## Limitations

- All state resets when mock server restarts
- No web push (notifications use polling)
- No native build — Capacitor / Android removed
- No real authentication (plaintext password in demo)

## License

Demo / handoff source. Do not deploy to production without replacing the mock backend with a real API.
```

- [ ] **Step 2: Sửa .gitignore**

Đảm bảo `.gitignore` có:

```
node_modules/
dist/
.env
.env.local
*.log
.DS_Store
.vscode/
.idea/
```

- [ ] **Step 3: Final typecheck + build**

```bash
npm run typecheck
npm run build 2>&1 | tail -20
```

Expected: pass, no error. Build size < 5MB total.

- [ ] **Step 4: Final smoke test**

Restart cả mock + dev server, login both roles, tạo ride, gửi chat, mở concierge chatbot. Note any bug.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "docs: README, gitignore, final smoke test"
```

---

## Task 14: Final verification + handoff bundle

**Files:** none

- [ ] **Step 1: Verify branding clean**

```bash
grep -rni "intercontinental\|sun.peninsula\|furama" --include="*.ts" --include="*.tsx" --include="*.json" --include="*.html" --include="*.md" . | grep -v node_modules | grep -v dist
```

Expected: 0 hits (or only `furama_user` localStorage key — acceptable).

- [ ] **Step 2: Verify no admin/staff/reception code leak**

```bash
grep -rln "AdminShell\|StaffPortal\|ReceptionPortal\|SuperAdmin" --include="*.ts" --include="*.tsx" . | grep -v node_modules
```

Expected: 0 files.

- [ ] **Step 3: Verify package size**

```bash
du -sh node_modules dist
ls -la mock-server/
```

Note size for README. Should be reasonable (< 500MB node_modules).

- [ ] **Step 4: Test cold-clone workflow**

```bash
cd /tmp
git clone /Users/bcmac/Desktop/projects/buggy-demo buggy-demo-test
cd buggy-demo-test
npm install
npm run mock &
sleep 2
npm run dev &
sleep 5
curl -s http://localhost:8007 | head -c 200
curl -s http://localhost:8008/health
# kill -9 background processes when done
pkill -f "vite\|mock-server"
```

Expected: cold-clone install + run works, health returns ok, frontend serves index.html.

- [ ] **Step 5: Tag release**

```bash
cd /Users/bcmac/Desktop/projects/buggy-demo
git tag v1.0.0-demo
```

- [ ] **Step 6: Tạo handoff zip (optional)**

```bash
cd /Users/bcmac/Desktop/projects
zip -r buggy-demo-v1.0.0.zip buggy-demo -x "buggy-demo/node_modules/*" "buggy-demo/dist/*" "buggy-demo/.git/*"
ls -lh buggy-demo-v1.0.0.zip
```

Expected: zip file ~5-20MB, ready to send.

- [ ] **Step 7: Final commit + summary**

```bash
git log --oneline | head -20
```

Hand off the zip (or push to a fresh GitHub repo) to the recipient with:
- Demo accounts
- Note: "Set VITE_GEMINI_API_KEY for real AI, otherwise mock chatbot is used"
- Note: "All state in-memory — restart `npm run mock` to reset"

---

## Out of scope (do not implement)

- Push notifications (Web Push VAPID) — use polling
- SSE / WebSocket — use polling like production
- Capacitor Android build
- Persistent storage for mock backend
- CI/CD setup
- Real authentication (passwords are plaintext in mock)

## Open questions for the implementer

If any of these come up while implementing, pause and ask:

1. `dataService.ts` has function X with no callers but unclear if it's safe to remove — check imports across `components/`, `pages/`, `hooks/` before deleting.
2. A hook in `hooks/` shows up only in admin code but has subtle dependencies — preserve it if any non-admin component imports it.
3. ConciergeChat may stream messages — if hybrid wrapper breaks streaming, fall back to mock-only and document the limitation in README.
