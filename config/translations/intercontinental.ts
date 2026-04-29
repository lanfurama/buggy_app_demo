/**
 * InterContinental Danang Sun Peninsula Resort Translations Override
 * 
 * File này chỉ chứa các translations cần override cho InterContinental.
 * Các translations khác sẽ dùng từ default.ts
 */

import { Translations } from './default';

export const RESORT_TRANSLATIONS: Translations = {
  en: {
    'hero_title': '{{RESORT_NAME}} Sun Peninsula',
    'concierge_welcome': 'Welcome to {{RESORT_NAME}}! How may I assist you today?',
    'hero_subtitle': 'Your luxury digital concierge experience',
    'login_resort_subtitle': 'Sun Peninsula {{LOCATION}}',
  },

  vi: {
    'hero_title': '{{RESORT_NAME}} Bán Đảo Sơn Trà',
    'concierge_welcome': 'Chào mừng đến {{RESORT_NAME}}! Tôi có thể giúp gì cho bạn?',
    'hero_subtitle': 'Trải nghiệm trợ lý kỹ thuật số sang trọng',
    'login_resort_subtitle': 'Bán Đảo Sơn Trà {{LOCATION}}',
  },
};
