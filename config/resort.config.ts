/**
 * Resort Configuration
 * 
 * File này chứa cấu hình riêng cho từng resort.
 * Khi setup cho resort mới, chỉ cần:
 * 1. Copy file này và đổi tên thành tên resort (ví dụ: config/intercontinental.config.ts)
 * 2. Thay đổi các giá trị trong RESORT_CONFIG
 * 3. Import và sử dụng trong LanguageContext
 */

import type { ServiceMenuConfig } from './serviceVisual.types';
import type { GuestUiConfig } from './guestUi.types';

export interface ResortConfig {
  /** Tên resort (sẽ thay thế {{RESORT_NAME}} trong translations) */
  resortName: string;
  
  /** Tên đầy đủ của resort */
  resortFullName: string;
  
  /** Địa điểm resort */
  location: string;
  
  /** Tọa độ địa lý trung tâm resort */
  coordinates: {
    lat: number;
    lng: number;
  };
  
  /** Màu chủ đạo (theme colors) */
  theme: {
    primary: string;
    secondary: string;
    accent: string;
  };
  
  /** Logo path */
  logoPath: string;
  
  /** Favicon path */
  faviconPath: string;
  
  /** App ID cho Capacitor (mobile app) */
  appId?: string;
  
  /** App Name cho Capacitor */
  appName?: string;

  /**
   * Tùy chỉnh icon (Lucide theo tên), ảnh, màu cho từng ô dịch vụ trên trang chủ
   * và màn đặt dịch vụ (merge với mặc định trong config/serviceVisual.ts).
   */
  serviceMenu?: ServiceMenuConfig;

  /**
   * Icon/ảnh cho luồng guest (nav, hero, banner, đơn hàng…), merge với mặc định trong config/guestUi.ts.
   */
  guestUi?: GuestUiConfig;
}

/**
 * Cấu hình mặc định cho Furama Resort
 * Để setup cho resort khác, tạo file config mới và export RESORT_CONFIG
 */
export const RESORT_CONFIG: ResortConfig = {
  resortName: 'Furama',
  resortFullName: 'Furama Resort Danang',
  location: 'Danang',
  coordinates: {
    lat: 16.0396,
    lng: 108.2483,
  },
  theme: {
    primary: 'emerald',
    secondary: 'amber',
    accent: 'stone',
  },
  logoPath: '/logo.png',
  faviconPath: '/logo.png',
  appId: 'com.furama.resort.concierge',
  appName: 'Furama Digital Concierge',
};

/**
 * Load resort config từ environment variable hoặc file config
 * Có thể override bằng cách set VITE_RESORT_CONFIG=intercontinental
 * và tạo file config/intercontinental.config.ts
 * 
 * Note: Với Vite, dynamic import cần explicit path.
 * Sử dụng config mapping trong config/index.ts để tránh dynamic import warning.
 */
export const loadResortConfig = async (): Promise<ResortConfig> => {
  const configName = import.meta.env.VITE_RESORT_CONFIG;
  
  if (configName) {
    try {
      // Import từ config index để tránh dynamic import warning
      const configIndex = await import('./index');
      const customConfig = configIndex.getResortConfig(configName);
      
      if (customConfig) {
        return customConfig;
      }
    } catch (error) {
      console.warn(`Failed to load resort config: ${configName}, using default`, error);
      return RESORT_CONFIG;
    }
  }
  
  return RESORT_CONFIG;
};

/**
 * Synchronous version - returns default config immediately
 * Use this for initial render, then update async if needed
 */
export const getDefaultResortConfig = (): ResortConfig => {
  return RESORT_CONFIG;
};
