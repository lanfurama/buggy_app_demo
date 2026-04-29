/**
 * Cấu hình icon/ảnh cho luồng guest (merge với mặc định trong config/guestUi.ts).
 * Chỉ cần khai báo phần muốn thay; phần không có vẫn dùng mặc định.
 */

export interface GuestAssetConfig {
  /** Tên icon trong LUCIDE_ICON_REGISTRY (config/lucideRegistry.ts) */
  iconName?: string;
  /** Nếu có, ưu tiên hiển thị ảnh thay cho icon */
  imageUrl?: string;
  imageAlt?: string;
}

export type GuestNavKey = 'home' | 'buggy' | 'chat' | 'orders' | 'account';

export interface GuestHeroConfig {
  primaryImageUrl?: string;
  fallbackImageUrls?: string[];
  /**
   * Lớp phủ (background-image).
   * Không khai báo = giữ mặc định; `null` = tắt overlay.
   */
  overlayImageUrl?: string | null;
  /**
   * Lớp scrim tối phía trên ảnh (class Tailwind), ví dụ bg-black/35.
   * Không khai báo = mặc định trong guestUi.ts; `null` = không vẽ lớp scrim.
   */
  overlayScrimClass?: string | null;
}

export interface GuestUiConfig {
  nav?: Partial<Record<GuestNavKey, GuestAssetConfig>>;
  home?: {
    hero?: GuestHeroConfig;
    exclusiveOffers?: GuestAssetConfig;
    emptyOffers?: GuestAssetConfig;
    promoDiscountTag?: GuestAssetConfig;
    promoValidUntil?: GuestAssetConfig;
  };
  header?: {
    logout?: GuestAssetConfig;
  };
  activeOrders?: {
    DINING?: GuestAssetConfig;
    SPA?: GuestAssetConfig;
    POOL?: GuestAssetConfig;
    BUTLER?: GuestAssetConfig;
    BUGGY?: GuestAssetConfig;
    HOUSEKEEPING?: GuestAssetConfig;
    default?: GuestAssetConfig;
  };
  buggy?: {
    car?: GuestAssetConfig;
    navigation?: GuestAssetConfig;
  };
  notification?: {
    bell?: GuestAssetConfig;
  };
}
