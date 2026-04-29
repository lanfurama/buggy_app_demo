/**
 * Config Index
 *
 * File này map các resort config để tránh dynamic import warning trong Vite.
 * Để thêm config cho resort mới:
 * 1. Tạo file config/[resort-name].config.ts
 * 2. Import và thêm vào RESORT_CONFIG_MAP dưới đây
 */

import { ResortConfig, RESORT_CONFIG } from './resort.config';
import { demoConfig } from './demo.config';

export { demoConfig };
export { demoConfig as defaultConfig };

/**
 * Map resort name to their config
 * Thêm entry mới khi có resort-specific config
 */
const RESORT_CONFIG_MAP: Record<string, ResortConfig> = {
  'demo': demoConfig,
  // Thêm các resort khác ở đây
};

/**
 * Get resort-specific config
 * Returns default config nếu không có custom config
 */
export const getResortConfig = (resortName: string): ResortConfig | undefined => {
  return RESORT_CONFIG_MAP[resortName.toLowerCase()];
};

/**
 * Get default config
 */
export const getDefaultConfig = (): ResortConfig => {
  return RESORT_CONFIG;
};

/**
 * Register resort config (for runtime registration if needed)
 */
export const registerResortConfig = (resortName: string, config: ResortConfig): void => {
  RESORT_CONFIG_MAP[resortName.toLowerCase()] = config;
};
