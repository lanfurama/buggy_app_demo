-- Insert FO Buggy Inventory 2025 data into vehicles table
-- Source: FO Buggy inventory 2025.xlsx - Sheet1.csv

-- Insert buggy data into existing vehicles table
-- Note: Table already exists with column name 'year_of_manufacture' and 'remark' (not remarks)

INSERT INTO vehicles (vehicle_number, model, vehicle_type, color, capacity, year_of_manufacture, remark, status) VALUES
('FO 01', 'Club car', 'BUGGY', 'Black', 5, 2013, 'good', 'AVAILABLE'),
('FO 03', 'Club car', 'BUGGY', 'Black', 5, 2013, 'good', 'AVAILABLE'),
('FO 05', 'Club car', 'BUGGY', 'White', 7, 2020, 'good', 'AVAILABLE'),
('FO 06', 'Club car', 'BUGGY', 'White', 7, 2020, 'good', 'AVAILABLE'),
('FO 07', 'Club car', 'BUGGY', 'White', 7, 2020, 'good', 'AVAILABLE'),
('FO 08', 'Club car', 'BUGGY', 'White', 7, 2020, 'good', 'AVAILABLE'),
('FO 09', 'Club car', 'BUGGY', 'White', 7, 2020, 'good', 'AVAILABLE'),
('FO 14', 'LVTong', 'BUGGY', 'Black', 7, 2016, 'good', 'AVAILABLE'),
('FO 15', 'LVTong', 'BUGGY', 'Black', 7, 2017, 'good', 'AVAILABLE'),
('FO 16', 'LVTong', 'BUGGY', 'Black', 7, 2017, 'good', 'AVAILABLE'),
('FO 17', 'LVTong', 'BUGGY', 'White', 7, 2017, 'good', 'AVAILABLE'),
('FO 18', 'LVTong', 'BUGGY', 'Black', 7, 2017, 'good', 'AVAILABLE'),
('FO 19', 'LVTong', 'BUGGY', 'Black', 7, 2017, 'good', 'AVAILABLE'),
('FO 20', 'Eagel', 'BUGGY', 'Black', 13, 2012, 'good', 'AVAILABLE'),
('FO 21', 'Eagel', 'BUGGY', 'Black', 13, 2012, 'good', 'AVAILABLE'),
('FO 22', 'Eagel', 'BUGGY', 'Black', 13, 2012, 'good', 'AVAILABLE'),
('ITRAM-01', 'Eagel', 'BUGGY', 'Black', 13, 2012, 'good', 'AVAILABLE'),
('ITRAM-02', 'Eagel', 'BUGGY', 'Black', 13, 2012, 'good', 'AVAILABLE'),
('PVD 01', 'Eagel', 'BUGGY', 'White', 13, NULL, 'good', 'AVAILABLE'),
('PVD 02', 'Eagel', 'BUGGY', 'Black', 13, NULL, NULL, 'AVAILABLE'),
('PVD 03', 'Eagel', 'BUGGY', 'Black', 13, NULL, NULL, 'AVAILABLE')
ON CONFLICT (vehicle_number) DO UPDATE SET
    model = EXCLUDED.model,
    vehicle_type = EXCLUDED.vehicle_type,
    color = EXCLUDED.color,
    capacity = EXCLUDED.capacity,
    year_of_manufacture = EXCLUDED.year_of_manufacture,
    remark = EXCLUDED.remark;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_vehicles_vehicle_number ON vehicles(vehicle_number);
CREATE INDEX IF NOT EXISTS idx_vehicles_status ON vehicles(status);
CREATE INDEX IF NOT EXISTS idx_vehicles_vehicle_type ON vehicles(vehicle_type);

-- Show summary
SELECT 
    COUNT(*) as total_vehicles,
    COUNT(CASE WHEN vehicle_type = 'BUGGY' THEN 1 END) as total_buggies,
    COUNT(CASE WHEN status = 'AVAILABLE' THEN 1 END) as available_vehicles
FROM vehicles;