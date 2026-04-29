// Fetches historical ride reports and aggregate statistics from the API
import { apiClient } from '../apiClient';
import { RideRequest, BuggyStatus } from '../../types';

export interface HistoricalReportParams {
  startDate?: string;
  endDate?: string;
  period?: 'day' | 'week' | 'month';
  driverId?: string;
  status?: BuggyStatus;
}

export interface ReportStatistics {
  totalRides: number;
  totalGuests: number;
  avgRating: number;
  totalRatings: number;
  avgResponseTime: number;
  avgTripTime: number;
  ridesByStatus: Record<string, number>;
  ridesByDriver: Array<{ driver_id: number; driver_name: string; ride_count: number }>;
}

function mapReportRide(r: any): RideRequest {
  let ts: number;
  if (r.timestamp && typeof r.timestamp === 'number' && r.timestamp > 0) { ts = r.timestamp; }
  else if (r.created_at) { const d = new Date(r.created_at); ts = isNaN(d.getTime()) ? Date.now() : d.getTime(); }
  else { ts = Date.now(); }
  return {
    id: r.id.toString(), guestName: r.guest_name || 'Guest', roomNumber: r.room_number,
    pickup: r.pickup, destination: r.destination, status: r.status as BuggyStatus, timestamp: ts,
    driverId: r.driver_id ? r.driver_id.toString() : undefined, eta: r.eta || undefined,
    pickedUpAt: r.pick_timestamp ? new Date(r.pick_timestamp).getTime() : r.picked_up_at ? new Date(r.picked_up_at).getTime() : undefined,
    completedAt: r.drop_timestamp ? new Date(r.drop_timestamp).getTime() : r.completed_at ? new Date(r.completed_at).getTime() : undefined,
    confirmedAt: r.assigned_timestamp ? new Date(r.assigned_timestamp).getTime() : r.assigned_at ? new Date(r.assigned_at).getTime() : undefined,
    rating: r.rating || undefined, feedback: r.feedback || undefined,
    guestCount: r.guest_count || 1, notes: r.notes || undefined,
  };
}

export const getHistoricalRideReports = async (params: HistoricalReportParams): Promise<RideRequest[]> => {
  try {
    const q = new URLSearchParams();
    if (params.startDate) q.append('startDate', params.startDate);
    if (params.endDate) q.append('endDate', params.endDate);
    if (params.period) q.append('period', params.period);
    if (params.driverId) q.append('driverId', params.driverId);
    if (params.status) q.append('status', params.status);
    const dbRides = await apiClient.get<any[]>(`/ride-requests/reports/historical?${q.toString()}`);
    return dbRides.map(mapReportRide);
  } catch (error) {
    console.error('Failed to fetch historical ride reports:', error);
    return [];
  }
};

export const getReportStatistics = async (params: Omit<HistoricalReportParams, 'status'>): Promise<ReportStatistics> => {
  try {
    const q = new URLSearchParams();
    if (params.startDate) q.append('startDate', params.startDate);
    if (params.endDate) q.append('endDate', params.endDate);
    if (params.period) q.append('period', params.period);
    if (params.driverId) q.append('driverId', params.driverId);
    return await apiClient.get<ReportStatistics>(`/ride-requests/reports/statistics?${q.toString()}`);
  } catch (error) {
    console.error('Failed to fetch report statistics:', error);
    return { totalRides: 0, totalGuests: 0, avgRating: 0, totalRatings: 0, avgResponseTime: 0, avgTripTime: 0, ridesByStatus: {}, ridesByDriver: [] };
  }
};
