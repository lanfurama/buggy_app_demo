// Report model: rides-over-time, avg-wait-time, driver-performance, fleet-status queries
import pool from '../_config/database.js';

type Range = 'today' | '7days' | 'month' | 'custom';

export function getDateRange(range: Range, from?: string, to?: string) {
  const now = new Date();
  const end = to ? new Date(to + 'T23:59:59.999') : new Date(now);
  if (range === 'today') {
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    return { start, end, groupBy: 'hour' as const };
  }
  if (range === '7days') {
    const start = new Date(now); start.setDate(now.getDate() - 6); start.setHours(0, 0, 0, 0);
    return { start, end, groupBy: 'day' as const };
  }
  if (range === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    return { start, end, groupBy: 'day' as const };
  }
  const start = from ? new Date(from + 'T00:00:00') : new Date(now.getFullYear(), now.getMonth(), 1);
  return { start, end, groupBy: 'day' as const };
}

export async function getRidesOverTime(range: Range, from?: string, to?: string) {
  const { start, end, groupBy } = getDateRange(range, from, to);
  if (groupBy === 'hour') {
    const { rows } = await pool.query(
      `SELECT EXTRACT(HOUR FROM created_at)::int AS bucket, COUNT(*)::int AS count
       FROM ride_requests WHERE created_at >= $1 AND created_at < $2
       GROUP BY bucket ORDER BY bucket`,
      [start, end]
    );
    const data = Array(24).fill(0);
    rows.forEach((r: any) => { data[r.bucket] = r.count; });
    return { labels: Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`), data };
  }
  const { rows } = await pool.query(
    `SELECT created_at::date AS bucket, COUNT(*)::int AS count
     FROM ride_requests WHERE created_at >= $1 AND created_at < $2
     GROUP BY bucket ORDER BY bucket`,
    [start, end]
  );
  const dateMap = new Map<string, number>(rows.map((r: any) => [r.bucket.toISOString().split('T')[0], r.count]));
  const labels: string[] = []; const data: number[] = [];
  const cur = new Date(start);
  while (cur <= end) {
    const key = cur.toISOString().split('T')[0];
    labels.push(key); data.push(dateMap.get(key) ?? 0);
    cur.setDate(cur.getDate() + 1);
  }
  return { labels, data };
}

export async function getAvgWaitTime(range: Range, from?: string, to?: string) {
  const { start, end, groupBy } = getDateRange(range, from, to);
  const bucket = groupBy === 'hour'
    ? `EXTRACT(HOUR FROM created_at)::int`
    : `created_at::date`;
  const { rows } = await pool.query(
    `SELECT ${bucket} AS bucket,
       AVG((EXTRACT(EPOCH FROM assigned_timestamp) * 1000 - timestamp) / 60000.0)::numeric(10,2) AS avg_minutes
     FROM ride_requests
     WHERE created_at >= $1 AND created_at < $2 AND assigned_timestamp IS NOT NULL
     GROUP BY bucket ORDER BY bucket`,
    [start, end]
  );
  const overall = rows.length ? rows.reduce((s: number, r: any) => s + parseFloat(r.avg_minutes), 0) / rows.length : 0;
  const byPeriod = rows.map((r: any) => ({
    label: groupBy === 'hour' ? `${String(r.bucket).padStart(2, '0')}:00` : r.bucket.toISOString?.().split('T')[0] ?? String(r.bucket),
    avgMinutes: parseFloat(r.avg_minutes),
  }));
  return { avgWaitMinutes: Math.round(overall * 10) / 10, byPeriod };
}

export async function getDriverPerformanceReport(range: Range, from?: string, to?: string) {
  const { start, end } = getDateRange(range, from, to);
  const hoursInPeriod = Math.max(1, (end.getTime() - start.getTime()) / 3_600_000);
  const { rows } = await pool.query(
    `SELECT u.id AS driver_id,
       COALESCE(NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || u.last_name), ''), 'Driver ' || u.id::text) AS driver_name,
       COUNT(r.id)::int AS total_rides,
       COUNT(r.id) FILTER (WHERE r.status = 'COMPLETED')::int AS completed_rides,
       COALESCE(AVG(CASE WHEN r.assigned_timestamp IS NOT NULL
         THEN (EXTRACT(EPOCH FROM r.assigned_timestamp)*1000 - r.timestamp)/60000.0 END)::numeric(10,2), 0) AS avg_wait_minutes
     FROM users u
     LEFT JOIN ride_requests r ON r.driver_id = u.id AND r.created_at >= $1 AND r.created_at < $2
     WHERE u.role = 'DRIVER'
     GROUP BY u.id, u.last_name, u.first_name
     ORDER BY completed_rides DESC, total_rides DESC`,
    [start, end]
  );
  return rows.map((r: any) => ({
    driverId: r.driver_id,
    driverName: r.driver_name,
    totalRides: r.total_rides,
    completedRides: r.completed_rides,
    cancelledRides: Math.max(0, r.total_rides - r.completed_rides),
    avgWaitTime: parseFloat(r.avg_wait_minutes),
    onTimeRate: r.total_rides > 0 ? Math.round((r.completed_rides / r.total_rides) * 1000) / 10 : 0,
    avgRidesPerHour: Math.round((r.total_rides / hoursInPeriod) * 100) / 100,
  }));
}

export async function getFleetStatus() {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE status = 'IN_USE')::int AS active,
       COUNT(*) FILTER (WHERE status = 'AVAILABLE')::int AS idle,
       COUNT(*) FILTER (WHERE status IN ('MAINTENANCE','OUT_OF_SERVICE'))::int AS offline
     FROM vehicles`
  );
  const r = rows[0];
  return {
    total: r.total, active: r.active, idle: r.idle, offline: r.offline,
    breakdown: [
      { status: 'active', count: r.active },
      { status: 'idle', count: r.idle },
      { status: 'offline', count: r.offline },
    ],
  };
}
