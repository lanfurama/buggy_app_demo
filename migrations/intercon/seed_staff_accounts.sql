-- Seed data for Staff, Admin, Driver, Supervisor accounts
-- Password is '123' for all accounts

INSERT INTO public.users (last_name, room_number, role, password, language, first_name, full_name)
VALUES
  -- ADMINs
  ('Admin 1', 'admin01', 'ADMIN', '123', 'English', 'John', 'John Admin 1'),
  ('Admin 2', 'admin02', 'ADMIN', '123', 'English', 'Jane', 'Jane Admin 2'),
  ('Admin 3', 'admin03', 'ADMIN', '123', 'English', 'Bob', 'Bob Admin 3'),
  
  -- DRIVERs
  ('Driver 1', 'driver01', 'DRIVER', '123', 'Vietnamese', 'Hung', 'Hung Driver 1'),
  ('Driver 2', 'driver02', 'DRIVER', '123', 'Vietnamese', 'Nam', 'Nam Driver 2'),
  ('Driver 3', 'driver03', 'DRIVER', '123', 'Vietnamese', 'Lan', 'Lan Driver 3'),
  
  -- STAFFs
  ('Staff 1', 'staff01', 'STAFF', '123', 'English', 'Alice', 'Alice Staff 1'),
  ('Staff 2', 'staff02', 'STAFF', '123', 'English', 'Charlie', 'Charlie Staff 2'),
  ('Staff 3', 'staff03', 'STAFF', '123', 'English', 'David', 'David Staff 3'),
  
  -- SUPERVISORs
  ('Supervisor 1', 'sup01', 'SUPERVISOR', '123', 'English', 'Eve', 'Eve Supervisor 1'),
  ('Supervisor 2', 'sup02', 'SUPERVISOR', '123', 'English', 'Frank', 'Frank Supervisor 2'),
  ('Supervisor 3', 'sup03', 'SUPERVISOR', '123', 'English', 'Grace', 'Grace Supervisor 3')
ON CONFLICT (room_number, last_name) DO NOTHING;
