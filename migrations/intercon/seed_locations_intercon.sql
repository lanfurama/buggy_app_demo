-- Seed locations for InterContinental Danang Sun Peninsula Resort
-- This file was generated based on official location data
INSERT INTO public.locations (name, lat, lng, type) VALUES
('Reception (Heaven Level)', 16.122345, 108.317456, 'FACILITY'),
('Citron Restaurant', 16.122114, 108.317672, 'RESTAURANT'),
('La Maison 1888', 16.121021, 108.318625, 'RESTAURANT'),
('Long Bar', 16.120054, 108.319854, 'RESTAURANT'),
('Sea Level (Beach)', 16.119745, 108.320422, 'FACILITY'),
('L-O-N-G Pool', 16.120612, 108.319201, 'FACILITY'),
('Villa 101', 16.123000, 108.316000, 'VILLA'),
('Villa 202', 16.123500, 108.316500, 'VILLA'),
('Villa 303', 16.124000, 108.317000, 'VILLA'),
('Gym & Wellness Center', 16.120500, 108.319500, 'FACILITY'),
('Sun Peninsula Club Lounge', 16.121500, 108.318000, 'FACILITY')
ON CONFLICT (name) DO UPDATE SET
  lat = EXCLUDED.lat,
  lng = EXCLUDED.lng,
  type = EXCLUDED.type;
