// Core model: RideRequest interface, simple queries (getById/getByStatus/delete), and combined barrel export
import pool from '../_config/database.js';
import { getAll, getByRoomNumber, getSharedRidesInfo } from './rideRequestQueryModel.js';
import { getActiveByRoomNumber } from './rideRequestActiveModel.js';
import { create } from './rideRequestCreateModel.js';
import { update, delete_ as deleteFn, deleteAllActiveByRoom } from './rideRequestUpdateModel.js';
import { getHistoricalReports } from './rideRequestReportModel.js';
import { getReportStatistics, getDriverPerformanceStats } from './rideRequestStatsModel.js';
import { getActiveRideCountForRoom, getActiveRidesForRoom } from './rideRequestRoomCapModel.js';

export interface RideRequest {
  id: number;
  guest_name: string;
  room_number: string;
  pickup: string;
  destination: string;
  status: 'IDLE' | 'SEARCHING' | 'ASSIGNED' | 'ARRIVING' | 'ON_TRIP' | 'COMPLETED' | 'CANCELLED';
  timestamp: number;
  driver_id?: number;
  eta?: number;
  rating?: number | null;
  feedback?: string | null;
  guest_count?: number;
  notes?: string | null;
  created_at: Date;
  updated_at: Date;
  assigned_timestamp?: Date;
  pick_timestamp?: Date;
  drop_timestamp?: Date;
  is_merged?: boolean;
  segments?: unknown;
  merged_progress?: number;
  merged_into_id?: number | null;
}

async function getById(id: number): Promise<RideRequest | null> {
  const result = await pool.query(
    `SELECT r.*, u.last_name as driver_name FROM ride_requests r LEFT JOIN users u ON r.driver_id = u.id WHERE r.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function getByStatus(status: RideRequest['status']): Promise<RideRequest[]> {
  const result = await pool.query(
    `SELECT r.*, u.last_name as driver_name FROM ride_requests r LEFT JOIN users u ON r.driver_id = u.id WHERE r.status = $1 ORDER BY r.timestamp DESC`,
    [status]
  );
  return result.rows;
}

export const rideRequestModel = {
  getAll, getById, getByRoomNumber, getActiveByRoomNumber, getByStatus,
  create, update, delete: deleteFn, deleteAllActiveByRoom,
  getHistoricalReports, getReportStatistics, getDriverPerformanceStats,
  getActiveRideCountForRoom, getActiveRidesForRoom, getSharedRidesInfo,
};
