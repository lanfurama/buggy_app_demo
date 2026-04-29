-- Add composite index to speed up per-room active ride cap queries.
-- Used by: SELECT COUNT(*) FROM ride_requests WHERE room_number = $1 AND status NOT IN ('COMPLETED','CANCELLED')
CREATE INDEX IF NOT EXISTS idx_ride_requests_room_status
  ON ride_requests (room_number, status);
