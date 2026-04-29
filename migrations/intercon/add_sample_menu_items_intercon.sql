-- Add sample menu items for InterContinental Danang
-- Flattened structure to match the current schema (one row per language)

INSERT INTO public.menu_items (name, price, category, description, language) VALUES
-- 1. Pho Bo
('Pho Bo (Beef Noodle Soup)', 350000, 'Dining', 'Traditional Vietnamese beef noodle soup served with fresh herbs', 'English'),
('Phở Bò', 350000, 'Dining', 'Phở bò truyền thống phục vụ kèm rau thơm tươi', 'Vietnamese'),
('포보 (소고기 쌀국수)', 350000, 'Dining', '신선한 허브와 함께 제공되는 전통 베트남 소고기 쌀국수', 'Korean'),
('フォー・ボー', 350000, 'Dining', '新鮮なハーブを添えた伝統的なベトナムの牛肉のフォー', 'Japanese'),
('越南牛肉粉', 350000, 'Dining', '配以新鲜香草的传统越南牛肉河粉', 'Chinese'),

-- 2. Swedish Massage
('Swedish Massage (60 min)', 1500000, 'Spa', 'Relieve tension and improve circulation with this classic massage', 'English'),
('Massage Thụy Điển (60 phút)', 1500000, 'Spa', 'Giảm căng thẳng và cải thiện lưu thông máu với bài massage cổ điển này', 'Vietnamese'),
('스웨디시 마사지 (60분)', 1500000, 'Spa', '긴장을 완화하고 혈액 순환을 개선하는 클래식 마사지', 'Korean'),
('スウェディッシュマッサージ (60分)', 1500000, 'Spa', '緊張を和らげ、血行を促進するクラシックなマッサージ', 'Japanese'),

-- 3. Butler Service
('Butler Service - Packing/Unpacking', 0, 'Butler', 'Professional assistance with your luggage and wardrobe', 'English'),
('Dịch vụ Quản gia - Sắp xếp hành lý', 0, 'Butler', 'Hỗ trợ chuyên nghiệp cho hành lý và trang phục của bạn', 'Vietnamese'),
('버틀러 서비스 - 짐 정리/풀기', 0, 'Butler', '수하물 및 의류 관리를 위한 전문적인 지원', 'Korean'),

-- 4. Mojito
('Poolside Cocktail - Mojito', 180000, 'Pool', 'Refreshing mint and lime cocktail served by the pool', 'English'),
('Mojito Cạnh Hồ Bơi', 180000, 'Pool', 'Cocktail bạc hà và chanh tươi mát phục vụ tại hồ bơi', 'Vietnamese'),
('풀사이드 칵테일 - 모히토', 180000, 'Pool', '풀사이드에서 즐기는 상큼한 민트와 라임 칵테일', 'Korean'),

-- 5. Wagyu Burger
('Wagyu Beef Burger', 550000, 'Dining', 'Premium Wagyu beef patty with truffle mayo and fries', 'English'),
('Burger Bò Wagyu', 550000, 'Dining', 'Thịt bò Wagyu cao cấp với sốt mayo nấm truffle và khoai tây chiên', 'Vietnamese'),
('와규 소고기 버거', 550000, 'Dining', '트러플 마요네즈와 감자튀김을 곁들인 프리미엄 와규 소고기 패티', 'Korean'),

-- 6. Vietnamese Coffee
('Vietnamese Coffee (Ca Phe Sua Da)', 95000, 'Dining', 'Traditional iced coffee with condensed milk', 'English'),
('Cà Phê Sữa Đá', 95000, 'Dining', 'Cà phê đá truyền thống với sữa đặc', 'Vietnamese'),
('베트남 연유 커피', 95000, 'Dining', '연유를 넣은 전통 아이스 커피', 'Korean');
