/**
 * Config Index
 * 
 * File này map các resort config để tránh dynamic import warning trong Vite.
 * Để thêm config cho resort mới:
 * 1. Tạo file config/[resort-name].config.ts
 * 2. Import và thêm vào RESORT_CONFIG_MAP dưới đây
 */

import { ResortConfig, RESORT_CONFIG } from './resort.config';

// Import resort-specific configs (static imports)
// Thêm imports cho các resort mới ở đây
import { RESORT_CONFIG as intercontinentalConfig } from './intercontinental.config';
import { RESORT_CONFIG as furamaConfig } from './furama.config';

/**
 * Map resort name to their config
 * Thêm entry mới khi có resort-specific config
 */
const RESORT_CONFIG_MAP: Record<string, ResortConfig> = {
  'intercontinental': intercontinentalConfig,
  'furama': furamaConfig,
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
