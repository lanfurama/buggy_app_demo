/**
 * InterContinental Danang Sun Peninsula Resort Configuration
 * 
 * Resort Information:
 * - Address: Bai Bac, Son Tra Peninsula, Danang, 550000, Vietnam
 * - Coordinates: 16.1205°N, 108.30616°E
 * - Located on Son Tra Peninsula (Monkey Mountain)
 */

import { ResortConfig } from './resort.config';

export const RESORT_CONFIG: ResortConfig = {
  resortName: 'InterContinental',
  resortFullName: 'InterContinental Danang Sun Peninsula',
  location: 'Danang',
  coordinates: {
    lat: 16.1205,
    lng: 108.30616,
  },
  theme: {
    primary: 'blue',
    secondary: 'gold',
    accent: 'slate',
  },
  logoPath: '/intercontinental-logo.png',
  faviconPath: '/intercontinental-favicon.png',
  appId: 'com.intercontinental.danang.concierge',
  appName: 'InterContinental Danang Digital Concierge',

  /**
   * Hero banner: ảnh bãi biển resort + scrim slate (khác Furama emerald).
   */
  guestUi: {
    home: {
      hero: {
        primaryImageUrl:
          'https://www.danang.intercontinental.com/wp-content/uploads/2023/08/Beach-Landscape-Shot-scaled.jpg',
        fallbackImageUrls: [],
        overlayImageUrl:
          'https://www.danang.intercontinental.com/wp-content/uploads/2023/08/Beach-Landscape-Shot-scaled.jpg',
        overlayScrimClass: 'bg-slate-950/40',
      },
    },
  },

  /**
   * Tùy chỉnh menu dịch vụ (icon Lucide, ảnh, lớp Tailwind). Xem config/serviceVisual.types.ts
   * Ví dụ:
   * serviceMenu: {
   *   items: {
   *     SPA: { iconName: 'Heart', homeIconColor: 'text-rose-600', imageUrl: '/uploads/spa-icon.png' },
   *   },
   * },
   */
};
