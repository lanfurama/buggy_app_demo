/**
 * Example: InterContinental Resort Translations Override
 * 
 * File này chỉ chứa các translations cần override cho InterContinental.
 * Các translations khác sẽ dùng từ default.ts
 * 
 * Để sử dụng:
 * 1. Copy file này thành config/translations/intercontinental.ts
 * 2. Chỉnh sửa các translations cần thiết
 * 3. Translations sẽ tự động merge với default.ts
 */

import { Translations } from './default';

export const RESORT_TRANSLATIONS: Translations = {
  English: {
    // Override hero title
    'hero_title': '{{RESORT_NAME}} Sun Peninsula',
    
    // Override welcome message
    'concierge_welcome': 'Welcome to {{RESORT_NAME}}! How may I assist you today?',
    
    // Override location trong subtitle nếu cần
    'hero_subtitle': 'Your luxury digital concierge experience',
    
    // Có thể override thêm các keys khác...
  },
  
  Vietnamese: {
    'hero_title': '{{RESORT_NAME}} Bán Đảo Sơn Trà',
    'concierge_welcome': 'Chào mừng đến {{RESORT_NAME}}! Tôi có thể giúp gì cho bạn?',
    'hero_subtitle': 'Trải nghiệm trợ lý kỹ thuật số sang trọng',
  },
  
  // Có thể thêm các ngôn ngữ khác nếu cần
  // Korean: { ... },
  // Japanese: { ... },
};
