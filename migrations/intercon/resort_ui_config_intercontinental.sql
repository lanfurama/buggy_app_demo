-- Migration: resort_ui_config
-- Lưu toàn bộ cấu hình giao diện khách (icon, ảnh, màu sắc, text) cho từng resort.
-- Admin portal đọc/ghi bảng này; guest frontend load về và merge với default TS.

CREATE TABLE IF NOT EXISTS public.resort_ui_config (
  id              SERIAL PRIMARY KEY,

  -- Định danh resort (unique key nghiệp vụ, ví dụ: 'intercontinental', 'furama')
  resort_id       TEXT        NOT NULL UNIQUE,

  -- ─── Thông tin cơ bản ────────────────────────────────────────────────────────
  resort_name      TEXT        NOT NULL,
  resort_full_name TEXT        NOT NULL,
  location_name    TEXT        NOT NULL DEFAULT '',
  coordinates      JSONB       NOT NULL DEFAULT '{"lat": 0, "lng": 0}',

  -- ─── Thương hiệu ─────────────────────────────────────────────────────────────
  -- theme.primary / secondary / accent: tên màu Tailwind, ví dụ "emerald"
  theme            JSONB       NOT NULL DEFAULT '{"primary":"emerald","secondary":"amber","accent":"stone"}',
  logo_url         TEXT,
  favicon_url      TEXT,
  app_id           TEXT,
  app_name         TEXT,

  -- ─── Giao diện khách – icon & ảnh ────────────────────────────────────────────
  -- Cấu trúc khớp GuestUiConfig (config/guestUi.types.ts):
  --   nav.{home|buggy|chat|orders|account}     → {iconName, imageUrl, imageAlt}
  --   home.hero                                → {primaryImageUrl, fallbackImageUrls,
  --                                               overlayImageUrl, overlayScrimClass}
  --   home.{exclusiveOffers|emptyOffers|       → {iconName, imageUrl, imageAlt}
  --         promoDiscountTag|promoValidUntil}
  --   header.logout                            → {iconName, imageUrl, imageAlt}
  --   activeOrders.{DINING|SPA|POOL|BUTLER|    → {iconName, imageUrl, imageAlt}
  --                 BUGGY|HOUSEKEEPING|default}
  --   buggy.{car|navigation}                   → {iconName, imageUrl, imageAlt}
  --   notification.bell                        → {iconName, imageUrl, imageAlt}
  guest_ui         JSONB       NOT NULL DEFAULT '{}',

  -- ─── Service menu – visual override ──────────────────────────────────────────
  -- Cấu trúc khớp ServiceMenuConfig (config/serviceVisual.types.ts):
  --   items.{DINING|SPA|POOL|BUTLER|EVENTS|BUGGY} → ServiceVisualFlat (partial)
  --     iconName, imageUrl, imageAlt,
  --     homeLightBg, homeIconBg, homeIconColor, homeBorderColor, homeShadowColor,
  --     bookingGradient, bookingBtnGradient, bookingLightBg, bookingTextColor,
  --     bookingBorderColor, bookingShadowColor, bookingPageBg
  service_menu     JSONB       NOT NULL DEFAULT '{}',

  -- ─── Metadata ─────────────────────────────────────────────────────────────────
  is_active        BOOLEAN     NOT NULL DEFAULT true,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Tự động cập nhật updated_at khi row thay đổi
CREATE OR REPLACE FUNCTION public.set_resort_ui_config_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_resort_ui_config_updated_at ON public.resort_ui_config;
CREATE TRIGGER trg_resort_ui_config_updated_at
  BEFORE UPDATE ON public.resort_ui_config
  FOR EACH ROW EXECUTE FUNCTION public.set_resort_ui_config_updated_at();

-- Index tìm kiếm theo resort_id (thường dùng nhất)
CREATE INDEX IF NOT EXISTS idx_resort_ui_config_resort_id ON public.resort_ui_config (resort_id);
CREATE INDEX IF NOT EXISTS idx_resort_ui_config_is_active  ON public.resort_ui_config (is_active);

-- ─── Seed data mẫu – Intercontinental ────────────────────────────────────────
INSERT INTO public.resort_ui_config (
  resort_id,
  resort_name,
  resort_full_name,
  location_name,
  coordinates,
  theme,
  logo_url,
  favicon_url,
  app_id,
  app_name,
  guest_ui,
  service_menu,
  is_active
) VALUES (
  'intercontinental',
  'InterContinental',
  'InterContinental Danang Sun Peninsula Resort',
  'Danang',
  '{"lat": 16.1167, "lng": 108.2833}',
  '{"primary": "blue", "secondary": "amber", "accent": "stone"}',
  '/logo.png',
  '/logo.png',
  'com.intercontinental.resort.concierge',
  'IHG Digital Concierge',
  '{
    "nav": {
      "home":   {"iconName": "Home"},
      "buggy":  {"iconName": "Car"},
      "chat":   {"iconName": "MessageSquare"},
      "orders": {"iconName": "ShoppingCart"},
      "account":{"iconName": "User"}
    },
    "home": {
      "hero": {
        "primaryImageUrl":    "https://www.danang.intercontinental.com/wp-content/uploads/2023/08/Beach-Landscape-Shot-scaled.jpg",
        "fallbackImageUrls":  [],
        "overlayImageUrl":    null,
        "overlayScrimClass":  "bg-slate-950/40"
      },
      "exclusiveOffers":  {"iconName": "Sparkles"},
      "emptyOffers":      {"iconName": "Tag"},
      "promoDiscountTag": {"iconName": "Tag"},
      "promoValidUntil":  {"iconName": "Calendar"}
    },
    "header": {
      "logout": {"iconName": "LogOut"}
    },
    "activeOrders": {
      "DINING":      {"iconName": "Utensils"},
      "SPA":         {"iconName": "Sparkles"},
      "POOL":        {"iconName": "Waves"},
      "BUTLER":      {"iconName": "User"},
      "BUGGY":       {"iconName": "Car"},
      "HOUSEKEEPING":{"iconName": "ShoppingBag"},
      "default":     {"iconName": "ShoppingBag"}
    },
    "buggy": {
      "car":        {"iconName": "Car"},
      "navigation": {"iconName": "Navigation"}
    },
    "notification": {
      "bell": {"iconName": "Bell"}
    }
  }',
  '{
    "items": {
      "DINING":  {"iconName": "Utensils"},
      "SPA":     {"iconName": "Sparkles"},
      "POOL":    {"iconName": "Waves"},
      "BUTLER":  {"iconName": "User"},
      "EVENTS":  {"iconName": "Calendar"},
      "BUGGY":   {"iconName": "Car"}
    }
  }',
  true
) ON CONFLICT (resort_id) DO NOTHING;
