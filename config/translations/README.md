# Resort Translations Setup Guide

## Cấu trúc

```
config/
  resort.config.ts          # Config chính cho resort
  translations/
    default.ts              # Translations mặc định (đầy đủ)
    [resort-name].ts        # Translations override cho resort cụ thể (optional)
```

## Cách setup cho resort mới

### Bước 1: Tạo file config cho resort

Tạo file `config/[resort-name].config.ts`:

```typescript
import { ResortConfig } from './resort.config';

export const RESORT_CONFIG: ResortConfig = {
  resortName: 'InterContinental',
  resortFullName: 'InterContinental Danang Sun Peninsula Resort',
  location: 'Danang',
  coordinates: {
    lat: 16.1234,
    lng: 108.5678,
  },
  theme: {
    primary: 'blue',
    secondary: 'gold',
    accent: 'slate',
  },
  logoPath: '/intercontinental-logo.png',
  faviconPath: '/intercontinental-favicon.png',
  appId: 'com.intercontinental.resort.concierge',
  appName: 'InterContinental Digital Concierge',
};
```

### Bước 2: (Optional) Tạo translations riêng

Nếu cần override một số translations, tạo file `config/translations/[resort-name].ts`:

```typescript
import { Translations } from './default';

export const RESORT_TRANSLATIONS: Translations = {
  English: {
    // Chỉ override các keys cần thay đổi
    'hero_title': '{{RESORT_NAME}} Sun Peninsula',
    'concierge_welcome': 'Welcome to {{RESORT_NAME}}! How may I assist you?',
  },
  Vietnamese: {
    'hero_title': '{{RESORT_NAME}} Bán Đảo Sơn Trà',
    'concierge_welcome': 'Chào mừng đến {{RESORT_NAME}}! Tôi có thể giúp gì cho bạn?',
  },
};
```

### Bước 3: Set environment variable

Trong file `.env` hoặc khi build:

```bash
VITE_RESORT_CONFIG=intercontinental
```

Hoặc trong `package.json` scripts:

```json
{
  "scripts": {
    "dev:intercontinental": "cross-env VITE_RESORT_CONFIG=intercontinental npm run dev"
  }
}
```

## Placeholders hỗ trợ

- `{{RESORT_NAME}}` - Tên resort (từ config.resortName)

## Lưu ý

1. File `default.ts` chứa tất cả translations mặc định
2. File resort-specific chỉ cần override keys cần thay đổi
3. Hệ thống sẽ tự động merge: resort-specific override default
4. Nếu không có file resort-specific, sẽ dùng translations mặc định
