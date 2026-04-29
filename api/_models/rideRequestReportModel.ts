// Historical ride report query: fetches completed rides filtered by date/driver/status
import pool from '../_config/database.js';
import type { RideRequest } from './rideRequestModel.js';

export async function getHistoricalReports(params: {
  startDate?: Date;
  endDate?: Date;
  period?: 'day' | 'week' | 'month';
  driverId?: number;
  status?: RideRequest['status'];
}): Promise<RideRequest[]> {
  let query = 'SELECT * FROM ride_requests WHERE 1=1';
  const values: any[] = [];
  let paramCount = 1;

  if (params.startDate) {
    query += ` AND (drop_timestamp >= $${paramCount} OR (drop_timestamp IS NULL AND created_at >= $${paramCount}))`;
    values.push(params.startDate);
    paramCount++;
  }
  if (params.endDate) {
    query += ` AND (drop_timestamp <= $${paramCount} OR (drop_timestamp IS NULL AND created_at <= $${paramCount}))`;
    values.push(params.endDate);
    paramCount++;
  }

  if (!params.startDate && !params.endDate && params.period) {
    const now = new Date();
    let startDate: Date;
    if (params.period === 'day') {
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
    } else if (params.period === 'week') {
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 7);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      startDate.setHours(0, 0, 0, 0);
    }
    query += ` AND (drop_timestamp >= $${paramCount} OR (drop_timestamp IS NULL AND created_at >= $${paramCount}))`;
    values.push(startDate);
    paramCount++;
  }

  if (params.driverId) {
    query += ` AND driver_id = $${paramCount}`;
    values.push(params.driverId);
    paramCount++;
  }

  if (params.status) {
    query += ` AND status = $${paramCount}`;
    values.push(params.status);
  } else {
    query += ` AND status = 'COMPLETED'`;
  }

  query += ' ORDER BY drop_timestamp DESC, created_at DESC';
  const result = await pool.query(query, values);
  return result.rows;
}
