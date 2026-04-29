/**
 * Cấu hình giao diện cho từng loại dịch vụ (menu trang chủ + màn đặt dịch vụ).
 * Override từng phần trong file resort config (serviceMenu.items).
 */

export type ServiceMenuId = 'DINING' | 'SPA' | 'POOL' | 'BUTLER' | 'EVENTS' | 'BUGGY';

/** Đầy đủ giá trị sau khi merge default + custom */
export interface ServiceVisualFlat {
  /** Tên component Lucide (xem SERVICE_MENU_ICON_NAMES trong config/serviceVisual.ts) */
  iconName: string;
  /** Nếu có, hiển thị ảnh thay cho icon Lucide */
  imageUrl?: string;
  imageAlt?: string;
  /** Thẻ menu trang chủ */
  homeGradient: string;
  homeLightBg: string;
  homeIconBg: string;
  homeIconColor: string;
  homeBorderColor: string;
  homeShadowColor: string;
  /** Màn ServiceBooking (DINING / SPA / POOL / BUTLER) */
  bookingGradient: string;
  bookingBtnGradient: string;
  bookingLightBg: string;
  bookingTextColor: string;
  bookingBorderColor: string;
  bookingShadowColor: string;
  bookingPageBg: string;
}

export type ServiceMenuItemCustomization = Partial<ServiceVisualFlat>;

export interface ServiceMenuConfig {
  items?: Partial<Record<ServiceMenuId, ServiceMenuItemCustomization>>;
}
