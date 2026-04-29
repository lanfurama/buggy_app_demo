// Aggregated ride statistics and driver performance stats queries
import { getHistoricalReports } from './rideRequestReportModel.js';
import { computeDriverStats } from '../_utils/driverPerformanceCalculator.js';
import type { RideRequest } from './rideRequestModel.js';

type ReportParams = { startDate?: Date; endDate?: Date; period?: 'day' | 'week' | 'month'; driverId?: number };

export async function getReportStatistics(params: ReportParams): Promise<{
  totalRides: number; totalGuests: number; avgRating: number; totalRatings: number;
  avgResponseTime: number; avgTripTime: number;
  ridesByStatus: Record<string, number>;
  ridesByDriver: Array<{ driver_id: number; driver_name: string; ride_count: number }>;
}> {
  const rides = await getHistoricalReports({ ...params, status: 'COMPLETED' });
  const totalRides = rides.length;
  const totalGuests = rides.reduce((s, r) => s + (r.guest_count || 1), 0);
  const ratedRides = rides.filter(r => r.rating != null);
  const totalRatings = ratedRides.length;
  const avgRating = totalRatings > 0 ? ratedRides.reduce((s, r) => s + (r.rating || 0), 0) / totalRatings : 0;

  const ridesWithRT = rides.filter(r => r.assigned_timestamp && r.timestamp);
  const totalRT = ridesWithRT.reduce((s, r) => {
    const rt = new Date(r.assigned_timestamp!).getTime() - Number(r.timestamp);
    return s + (rt > 0 ? rt : 0);
  }, 0);
  const avgResponseTime = ridesWithRT.length > 0 ? totalRT / ridesWithRT.length : 0;

  const ridesWithTT = rides.filter(r => r.drop_timestamp && r.pick_timestamp);
  const totalTT = ridesWithTT.reduce((s, r) => {
    const tt = new Date(r.drop_timestamp!).getTime() - new Date(r.pick_timestamp!).getTime();
    return s + (tt > 0 ? tt : 0);
  }, 0);
  const avgTripTime = ridesWithTT.length > 0 ? totalTT / ridesWithTT.length : 0;

  const ridesByStatus: Record<string, number> = {};
  rides.forEach(r => { ridesByStatus[r.status] = (ridesByStatus[r.status] || 0) + 1; });

  const driverMap = new Map<number, { driver_id: number; driver_name: string; ride_count: number }>();
  rides.forEach(r => {
    if (r.driver_id) {
      const e = driverMap.get(r.driver_id);
      if (e) { e.ride_count++; }
      else { driverMap.set(r.driver_id, { driver_id: r.driver_id, driver_name: `Driver ${r.driver_id}`, ride_count: 1 }); }
    }
  });

  return { totalRides, totalGuests, avgRating, totalRatings, avgResponseTime, avgTripTime, ridesByStatus, ridesByDriver: Array.from(driverMap.values()) };
}

export async function getDriverPerformanceStats(params: ReportParams): Promise<ReturnType<typeof computeDriverStats>> {
  const rides = await getHistoricalReports({ ...params, status: 'COMPLETED' });
  const { userModel } = await import('./userModel.js');
  const allUsers = await userModel.getAll();
  const drivers = allUsers.filter((u: any) => u.role === 'DRIVER');
  return computeDriverStats(rides as any, drivers);
}
