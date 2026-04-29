/**
 * Resort Configuration
 *
 * File này chứa cấu hình riêng cho từng resort.
 * Khi setup cho resort mới, chỉ cần:
 * 1. Copy file này và đổi tên thành tên resort (ví dụ: config/demo.config.ts)
 * 2. Thay đổi các giá trị trong demoConfig
 * 3. Import và sử dụng trong LanguageContext
 */

import type { ServiceMenuConfig } from './serviceVisual.types';
import type { GuestUiConfig } from './guestUi.types';
import { demoConfig } from './demo.config';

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
 * Cấu hình mặc định — trỏ về demoConfig
 */
export const RESORT_CONFIG: ResortConfig = demoConfig;

/**
 * Load resort config — always returns demoConfig for demo build.
 */
export const loadResortConfig = async (): Promise<ResortConfig> => {
  return demoConfig;
};

/**
 * Synchronous version - returns default config immediately.
 */
export const getDefaultResortConfig = (): ResortConfig => {
  return demoConfig;
};
