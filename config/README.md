# Resort Configuration System

Hệ thống config cho phép setup riêng cho từng resort khác nhau.

## Cấu trúc

```
config/
  resort.config.ts          # Config mặc định (Furama)
  README.md                 # File này
  translations/
    default.ts              # Translations mặc định
    README.md               # Hướng dẫn translations
```

## Quick Start

### Setup cho resort mới

1. **Copy và tạo config mới:**
   ```bash
   cp config/resort.config.ts config/intercontinental.config.ts
   ```

2. **Chỉnh sửa config:**
   - Đổi `resortName`, `resortFullName`, `location`
   - Cập nhật `coordinates`
   - Thay đổi `theme`, `logoPath`, `appId`, `appName`

3. **Register config trong `config/index.ts`:**
   ```typescript
   import { RESORT_CONFIG as intercontinentalConfig } from './intercontinental.config';
   
   const RESORT_CONFIG_MAP: Record<string, ResortConfig> = {
     'intercontinental': intercontinentalConfig,
   };
   ```

4. **Set environment variable:**
   ```bash
   VITE_RESORT_CONFIG=intercontinental
   ```

5. **(Optional) Tạo translations riêng:**
   - Xem `config/translations/README.md`
   - Nhớ register trong `config/translations/index.ts`

## Environment Variables

- `VITE_RESORT_CONFIG`: Tên config file (không có `.config.ts`)
  - Ví dụ: `VITE_RESORT_CONFIG=intercontinental` sẽ load `config/intercontinental.config.ts`

## Config Structure

```typescript
interface ResortConfig {
  resortName: string;           // Tên ngắn (thay {{RESORT_NAME}})
  resortFullName: string;        // Tên đầy đủ
  location: string;              // Địa điểm
  coordinates: {                 // Tọa độ trung tâm
    lat: number;
    lng: number;
  };
  theme: {                       // Màu chủ đạo
    primary: string;
    secondary: string;
    accent: string;
  };
  logoPath: string;              // Đường dẫn logo
  faviconPath: string;           // Đường dẫn favicon
  appId?: string;                // Capacitor app ID
  appName?: string;              // Capacitor app name
}
```

## Ví dụ

### Furama (default)
```typescript
resortName: 'Furama'
location: 'Danang'
coordinates: { lat: 16.0396, lng: 108.2483 }
```

### InterContinental
```typescript
resortName: 'InterContinental'
location: 'Danang'
coordinates: { lat: 16.1234, lng: 108.5678 }
```

## Usage trong code

```typescript
import { useTranslation } from '../contexts/LanguageContext';

const { t, resortName, resortConfig } = useTranslation();

// Sử dụng translation
const title = t('hero_title'); // "{{RESORT_NAME}} Danang" -> "Furama Danang"

// Sử dụng config
const logo = resortConfig.logoPath;
const theme = resortConfig.theme.primary;
```
