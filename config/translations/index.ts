/**
 * Translations Index
 * 
 * File này map các resort-specific translations để tránh dynamic import warning trong Vite.
 * Để thêm translations cho resort mới:
 * 1. Tạo file translations/[resort-name].ts
 * 2. Import và thêm vào RESORT_TRANSLATIONS_MAP dưới đây
 */

import { Translations } from './default';

/**
 * Map resort name (lowercase) to their translations
 * Thêm entry mới khi có resort-specific translations
 */
const RESORT_TRANSLATIONS_MAP: Record<string, Translations> = {
  // Thêm các resort khác ở đây
};

/**
 * Get resort-specific translations
 * Returns undefined nếu không có custom translations
 */
export const getResortTranslations = (resortName: string): Translations | undefined => {
  return RESORT_TRANSLATIONS_MAP[resortName.toLowerCase()];
};

/**
 * Register resort translations (for runtime registration if needed)
 */
export const registerResortTranslations = (resortName: string, translations: Translations): void => {
  RESORT_TRANSLATIONS_MAP[resortName.toLowerCase()] = translations;
};
