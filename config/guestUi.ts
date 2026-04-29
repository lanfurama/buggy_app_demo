import type { ResortConfig } from './resort.config';
import type {
  GuestAssetConfig,
  GuestHeroConfig,
  GuestNavKey,
  GuestUiConfig,
} from './guestUi.types';

function mergeAsset(base: GuestAssetConfig, o?: GuestAssetConfig): GuestAssetConfig {
  if (!o) return { ...base };
  return { ...base, ...o };
}

function mergeHero(defaults: GuestHeroConfig, o?: GuestHeroConfig): GuestHeroConfig {
  if (!o) return { ...defaults };
  return {
    primaryImageUrl: o.primaryImageUrl ?? defaults.primaryImageUrl,
    fallbackImageUrls: o.fallbackImageUrls ?? defaults.fallbackImageUrls,
    overlayImageUrl:
      o.overlayImageUrl !== undefined ? o.overlayImageUrl : defaults.overlayImageUrl,
    overlayScrimClass:
      o.overlayScrimClass !== undefined ? o.overlayScrimClass : defaults.overlayScrimClass,
  };
}

const DEFAULT_NAV: Record<GuestNavKey, GuestAssetConfig> = {
  home: { iconName: 'Home' },
  buggy: { iconName: 'Car' },
  chat: { iconName: 'MessageSquare' },
  orders: { iconName: 'ShoppingCart' },
  account: { iconName: 'User' },
};

const DEFAULT_HERO: GuestHeroConfig = {
  primaryImageUrl:
    'https://furamavietnam.com/wp-content/uploads/2025/10/furama-resort-danang.jpg',
  fallbackImageUrls: [
    'https://furamavietnam.com/wp-content/uploads/2018/07/Furama-Resort-Danang-Exterior-1920x1080.jpg',
    'https://furamavietnam.com/wp-content/uploads/2018/07/Furama-Resort-Danang-Pool-768x552.jpg',
  ],
  overlayImageUrl:
    'https://www.danang.intercontinental.com/wp-content/uploads/2023/08/Beach-Landscape-Shot-scaled.jpg',
  overlayScrimClass: 'bg-black/35',
};

const DEFAULT_ACTIVE_ORDER_ASSETS: Record<string, GuestAssetConfig> = {
  DINING: { iconName: 'Utensils' },
  SPA: { iconName: 'Sparkles' },
  POOL: { iconName: 'Waves' },
  BUTLER: { iconName: 'User' },
  BUGGY: { iconName: 'Car' },
  HOUSEKEEPING: { iconName: 'ShoppingBag' },
  default: { iconName: 'ShoppingBag' },
};

export interface MergedGuestUi {
  nav: Record<GuestNavKey, GuestAssetConfig>;
  home: {
    hero: GuestHeroConfig;
    exclusiveOffers: GuestAssetConfig;
    emptyOffers: GuestAssetConfig;
    promoDiscountTag: GuestAssetConfig;
    promoValidUntil: GuestAssetConfig;
  };
  header: { logout: GuestAssetConfig };
  activeOrders: Record<string, GuestAssetConfig>;
  buggy: { car: GuestAssetConfig; navigation: GuestAssetConfig };
  notification: { bell: GuestAssetConfig };
}

function mergeNav(o?: GuestUiConfig['nav']): Record<GuestNavKey, GuestAssetConfig> {
  return {
    home: mergeAsset(DEFAULT_NAV.home, o?.home),
    buggy: mergeAsset(DEFAULT_NAV.buggy, o?.buggy),
    chat: mergeAsset(DEFAULT_NAV.chat, o?.chat),
    orders: mergeAsset(DEFAULT_NAV.orders, o?.orders),
    account: mergeAsset(DEFAULT_NAV.account, o?.account),
  };
}

function mergeActiveOrders(o?: GuestUiConfig['activeOrders']): Record<string, GuestAssetConfig> {
  const keys = Object.keys(DEFAULT_ACTIVE_ORDER_ASSETS);
  const out: Record<string, GuestAssetConfig> = {};
  for (const k of keys) {
    out[k] = mergeAsset(
      DEFAULT_ACTIVE_ORDER_ASSETS[k]!,
      o?.[k as keyof NonNullable<GuestUiConfig['activeOrders']>]
    );
  }
  return out;
}

/**
 * Merge cấu hình guest UI: chỉ field có trong resort config thay thế mặc định.
 */
export function mergeGuestUi(resortConfig: ResortConfig): MergedGuestUi {
  const g = resortConfig.guestUi;
  return {
    nav: mergeNav(g?.nav),
    home: {
      hero: mergeHero(DEFAULT_HERO, g?.home?.hero),
      exclusiveOffers: mergeAsset({ iconName: 'Sparkles' }, g?.home?.exclusiveOffers),
      emptyOffers: mergeAsset({ iconName: 'Tag' }, g?.home?.emptyOffers),
      promoDiscountTag: mergeAsset({ iconName: 'Tag' }, g?.home?.promoDiscountTag),
      promoValidUntil: mergeAsset({ iconName: 'Calendar' }, g?.home?.promoValidUntil),
    },
    header: {
      logout: mergeAsset({ iconName: 'LogOut' }, g?.header?.logout),
    },
    activeOrders: mergeActiveOrders(g?.activeOrders),
    buggy: {
      car: mergeAsset({ iconName: 'Car' }, g?.buggy?.car),
      navigation: mergeAsset({ iconName: 'Navigation' }, g?.buggy?.navigation),
    },
    notification: {
      bell: mergeAsset({ iconName: 'Bell' }, g?.notification?.bell),
    },
  };
}

export function getActiveOrderAsset(merged: MergedGuestUi, type: string): GuestAssetConfig {
  return merged.activeOrders[type] ?? merged.activeOrders.default!;
}
