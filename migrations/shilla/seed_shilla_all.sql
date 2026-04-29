-- =============================================================================
-- Shilla Demo — All-in-one seed
-- =============================================================================
-- Gộp tất cả seed cho demo Shilla vào 1 file. Thứ tự chạy từ trên xuống:
--   1. DDL resort_ui_config (nếu schema clone chưa có)
--   2. UI config cho Shilla
--   3. Staff/admin/driver accounts
--   4. Locations (The Shilla Jeju — chỉnh nếu demo resort khác)
--   5. Menu items (4 món đại diện, đa ngôn ngữ)
--   6. Sample guests (4 khách)
--
-- Cách chạy:
--   psql -h 27.71.229.4 -p 6243 -U postgres \
--        -d furama_resort_digital_concierge_shilla \
--        -f migrations/shilla/seed_shilla_all.sql
--
-- Lưu ý: phải chạy setup_shilla_db.sh TRƯỚC để tạo DB + clone schema từ Furama.
-- =============================================================================

BEGIN;

-- ─── 1. DDL resort_ui_config (IF NOT EXISTS → an toàn chạy lặp) ───────────────
CREATE TABLE IF NOT EXISTS public.resort_ui_config (
  id               SERIAL PRIMARY KEY,
  resort_id        TEXT        NOT NULL UNIQUE,
  resort_name      TEXT        NOT NULL,
  resort_full_name TEXT        NOT NULL,
  location_name    TEXT        NOT NULL DEFAULT '',
  coordinates      JSONB       NOT NULL DEFAULT '{"lat": 0, "lng": 0}',
  theme            JSONB       NOT NULL DEFAULT '{"primary":"emerald","secondary":"amber","accent":"stone"}',
  logo_url         TEXT,
  favicon_url      TEXT,
  app_id           TEXT,
  app_name         TEXT,
  guest_ui         JSONB       NOT NULL DEFAULT '{}',
  service_menu     JSONB       NOT NULL DEFAULT '{}',
  is_active        BOOLEAN     NOT NULL DEFAULT true,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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

CREATE INDEX IF NOT EXISTS idx_resort_ui_config_resort_id ON public.resort_ui_config (resort_id);
CREATE INDEX IF NOT EXISTS idx_resort_ui_config_is_active ON public.resort_ui_config (is_active);


-- ─── 2. UI config cho Shilla ─────────────────────────────────────────────────
INSERT INTO public.resort_ui_config (
  resort_id, resort_name, resort_full_name, location_name, coordinates,
  theme, logo_url, favicon_url, app_id, app_name,
  guest_ui, service_menu, is_active
) VALUES (
  'shilla',
  'Shilla',
  'The Shilla Resort',
  -- TODO: Đổi location_name cho khớp resort demo ('Jeju' / 'Seoul' / …)
  'Jeju',
  -- TODO: Đổi tọa độ trung tâm resort — QUAN TRỌNG cho driver matching (Haversine)
  '{"lat": 33.2471, "lng": 126.4098}',
  -- Shilla brand gold/burgundy → Tailwind amber + rose
  '{"primary": "amber", "secondary": "rose", "accent": "stone"}',
  '/shilla-logo.png',
  '/shilla-favicon.png',
  'com.shilla.resort.concierge',
  'Shilla Digital Concierge',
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
        "primaryImageUrl":   "/shilla-hero.jpg",
        "fallbackImageUrls": [],
        "overlayImageUrl":   null,
        "overlayScrimClass": "bg-stone-950/40"
      },
      "exclusiveOffers":  {"iconName": "Sparkles"},
      "emptyOffers":      {"iconName": "Tag"},
      "promoDiscountTag": {"iconName": "Tag"},
      "promoValidUntil":  {"iconName": "Calendar"}
    },
    "header": { "logout": {"iconName": "LogOut"} },
    "activeOrders": {
      "DINING":       {"iconName": "Utensils"},
      "SPA":          {"iconName": "Sparkles"},
      "POOL":         {"iconName": "Waves"},
      "BUTLER":       {"iconName": "User"},
      "BUGGY":        {"iconName": "Car"},
      "HOUSEKEEPING": {"iconName": "ShoppingBag"},
      "default":      {"iconName": "ShoppingBag"}
    },
    "buggy": {
      "car":        {"iconName": "Car"},
      "navigation": {"iconName": "Navigation"}
    },
    "notification": { "bell": {"iconName": "Bell"} }
  }',
  '{
    "items": {
      "DINING": {"iconName": "Utensils"},
      "SPA":    {"iconName": "Sparkles"},
      "POOL":   {"iconName": "Waves"},
      "BUTLER": {"iconName": "User"},
      "EVENTS": {"iconName": "Calendar"},
      "BUGGY":  {"iconName": "Car"}
    }
  }',
  true
) ON CONFLICT (resort_id) DO UPDATE SET
  resort_name      = EXCLUDED.resort_name,
  resort_full_name = EXCLUDED.resort_full_name,
  location_name    = EXCLUDED.location_name,
  coordinates      = EXCLUDED.coordinates,
  theme            = EXCLUDED.theme,
  logo_url         = EXCLUDED.logo_url,
  favicon_url      = EXCLUDED.favicon_url,
  app_id           = EXCLUDED.app_id,
  app_name         = EXCLUDED.app_name,
  guest_ui         = EXCLUDED.guest_ui,
  service_menu     = EXCLUDED.service_menu,
  is_active        = EXCLUDED.is_active,
  updated_at       = NOW();


-- ─── 3. Staff/admin/driver accounts (password = '123' — DEMO ONLY) ────────────
INSERT INTO public.users (last_name, room_number, role, password, language, first_name, full_name) VALUES
  ('Admin 1',      'admin01',  'ADMIN',      '123', 'English',    'John',    'John Admin 1'),
  ('Admin 2',      'admin02',  'ADMIN',      '123', 'English',    'Jane',    'Jane Admin 2'),
  ('Driver 1',     'driver01', 'DRIVER',     '123', 'Vietnamese', 'Hung',    'Hung Driver 1'),
  ('Driver 2',     'driver02', 'DRIVER',     '123', 'Vietnamese', 'Nam',     'Nam Driver 2'),
  ('Driver 3',     'driver03', 'DRIVER',     '123', 'Vietnamese', 'Lan',     'Lan Driver 3'),
  ('Staff 1',      'staff01',  'STAFF',      '123', 'English',    'Alice',   'Alice Staff 1'),
  ('Staff 2',      'staff02',  'STAFF',      '123', 'English',    'Charlie', 'Charlie Staff 2'),
  ('Reception 1',  'rec01',    'RECEPTION',  '123', 'English',    'Mia',     'Mia Reception 1'),
  ('Supervisor 1', 'sup01',    'SUPERVISOR', '123', 'English',    'Eve',     'Eve Supervisor 1'),
  ('Supervisor 2', 'sup02',    'SUPERVISOR', '123', 'English',    'Frank',   'Frank Supervisor 2')
ON CONFLICT (room_number, last_name) DO NOTHING;


-- ─── 4. Locations (The Shilla Jeju — đổi tọa độ nếu demo resort Shilla khác) ──
INSERT INTO public.locations (name, lat, lng, type) VALUES
  ('Reception (Main Lobby)',  33.247100, 126.409800, 'FACILITY'),
  ('The Parkview',            33.247320, 126.410150, 'RESTAURANT'),
  ('Ara Restaurant',          33.246980, 126.409620, 'RESTAURANT'),
  ('The Lobby Lounge',        33.247180, 126.409880, 'RESTAURANT'),
  ('Indoor Pool',             33.246850, 126.410420, 'FACILITY'),
  ('Outdoor Pool',            33.246710, 126.410600, 'FACILITY'),
  ('Guerlain Spa',            33.247050, 126.410320, 'FACILITY'),
  ('Fitness Center',          33.247220, 126.410450, 'FACILITY'),
  ('Deluxe Ocean Room 1501',  33.246600, 126.409500, 'VILLA'),
  ('Deluxe Ocean Room 1502',  33.246620, 126.409550, 'VILLA'),
  ('Executive Suite 2001',    33.246500, 126.409400, 'VILLA'),
  ('Presidential Suite',      33.246400, 126.409300, 'VILLA'),
  ('Hallabong Garden',        33.247400, 126.410800, 'FACILITY'),
  ('Beach Access',            33.246200, 126.411000, 'FACILITY');
-- Note: bảng locations không có UNIQUE constraint trên name → không dùng ON CONFLICT.
-- Nếu chạy lặp sẽ duplicate; trong trường hợp đó truncate trước: TRUNCATE public.locations CASCADE;


-- ─── 5. Menu items (4 món × 3 ngôn ngữ) ──────────────────────────────────────
INSERT INTO public.menu_items (name, price, category, description, language) VALUES
  ('Jeju Bibimbap',                        380000, 'Dining', 'Signature rice bowl with Jeju black pork, seasonal vegetables and gochujang', 'English'),
  ('Cơm Trộn Jeju',                        380000, 'Dining', 'Cơm trộn Hàn Quốc với thịt heo đen Jeju, rau theo mùa và tương ớt gochujang',  'Vietnamese'),
  ('제주 비빔밥',                            380000, 'Dining', '제주 흑돼지와 제철 채소, 고추장을 곁들인 시그니처 비빔밥',                          'Korean'),

  ('Hallabong Mojito',                     220000, 'Pool',   'Refreshing cocktail with Jeju Hallabong tangerine, mint and lime',             'English'),
  ('Mojito Hallabong',                     220000, 'Pool',   'Cocktail tươi mát với quýt Hallabong đặc sản Jeju, bạc hà và chanh',            'Vietnamese'),
  ('한라봉 모히토',                          220000, 'Pool',   '제주 한라봉, 민트, 라임으로 만든 상큼한 칵테일',                                  'Korean'),

  ('Shilla Signature Massage (90 min)',    2200000, 'Spa',   'Deep-tissue therapy with warm volcanic stones from Jeju',                     'English'),
  ('Massage Signature Shilla (90 phút)',   2200000, 'Spa',   'Liệu pháp mô sâu với đá núi lửa Jeju ấm',                                     'Vietnamese'),
  ('신라 시그니처 마사지 (90분)',            2200000, 'Spa',   '제주 화산석을 이용한 딥티슈 테라피',                                             'Korean'),

  ('Butler Turndown Service',                    0, 'Butler','Evening turndown with traditional Korean hospitality',                        'English'),
  ('Dịch vụ Quản gia - Chuẩn bị giường tối',     0, 'Butler','Chuẩn bị giường buổi tối theo phong cách hiếu khách Hàn Quốc',                'Vietnamese'),
  ('버틀러 턴다운 서비스',                        0, 'Butler','전통 한국식 환대로 제공되는 저녁 턴다운 서비스',                                  'Korean');


-- ─── 6. Sample guests (4 khách đa ngôn ngữ) ──────────────────────────────────
INSERT INTO public.users (first_name, last_name, full_name, room_number, villa_type, role, language, check_in_code) VALUES
  ('Min-jun', 'Park',   'Min-jun Park',  '1501', 'Deluxe Ocean Room', 'GUEST', 'Korean',     'KOR1501'),
  ('Yuki',    'Sato',   'Yuki Sato',     '1502', 'Deluxe Ocean Room', 'GUEST', 'Japanese',   'JPN1502'),
  ('Emma',    'Wilson', 'Emma Wilson',   '2001', 'Executive Suite',   'GUEST', 'English',    'USA2001'),
  ('Van B',   'Tran',   'Tran Van B',    '2002', 'Executive Suite',   'GUEST', 'Vietnamese', 'VNM2002')
ON CONFLICT (room_number, last_name) DO NOTHING;


COMMIT;

-- ─── Verify ──────────────────────────────────────────────────────────────────
SELECT
  (SELECT COUNT(*) FROM public.resort_ui_config WHERE resort_id='shilla') AS ui_config,
  (SELECT COUNT(*) FROM public.users WHERE role IN ('ADMIN','DRIVER','STAFF','RECEPTION','SUPERVISOR')) AS staff_count,
  (SELECT COUNT(*) FROM public.users WHERE role='GUEST') AS guest_count,
  (SELECT COUNT(*) FROM public.locations) AS location_count,
  (SELECT COUNT(*) FROM public.menu_items) AS menu_count;
