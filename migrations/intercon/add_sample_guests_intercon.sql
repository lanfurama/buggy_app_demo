-- Add sample GUEST users from different countries with various languages
INSERT INTO public.users (first_name, last_name, full_name, room_number, villa_type, role, language, check_in_code) VALUES
('John', 'Smith', 'John Smith', '101', 'Penthouse', 'GUEST', 'English', 'USA101'),
('Yuki', 'Tanaka', 'Yuki Tanaka', '202', 'Seaside Villa', 'GUEST', 'Japanese', 'JPN202'),
('Ji-won', 'Kim', 'Ji-won Kim', '303', 'Hillside Villa', 'GUEST', 'Korean', 'KOR303'),
('Van A', 'Nguyen', 'Nguyen Van A', '404', 'Resort Classic', 'GUEST', 'Vietnamese', 'VNM404'),
('Wei', 'Li', 'Li Wei', '505', 'Earth Level Villa', 'GUEST', 'Chinese', 'CHN505'),
('Jean', 'Dupont', 'Jean Dupont', '606', 'Heaven Level Villa', 'GUEST', 'French', 'FRA606'),
('Ivan', 'Ivanov', 'Ivan Ivanov', '707', 'Sky Level Villa', 'GUEST', 'Russian', 'RUS707'),
('Emma', 'Wilson', 'Emma Wilson', '102', 'Penthouse', 'GUEST', 'English', 'USA102');
