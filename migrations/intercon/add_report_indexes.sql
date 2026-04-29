-- Indexes to support Fleet Control Report queries
-- Speeds up: rides-over-time, avg-wait-time, driver-performance endpoints

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_ride_requests_created_status
  ON ride_requests (created_at, status);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_ride_requests_driver_status
  ON ride_requests (driver_id, status)
  WHERE driver_id IS NOT NULL;
