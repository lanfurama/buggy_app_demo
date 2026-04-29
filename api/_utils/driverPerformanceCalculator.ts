// Pure calculation: aggregates ride data into per-driver performance scores
import type { RideRequest } from '../_models/rideRequestModel.js';

interface DriverStat {
  driver_id: number;
  driver_name: string;
  total_rides: number;
  avg_rating: number;
  rating_count: number;
  avg_response_time: number;
  avg_trip_time: number;
  performance_score: number;
}

interface DriverAccumulator {
  driver_id: number;
  driver_name: string;
  total_rides: number;
  total_rating: number;
  rating_count: number;
  total_response_time: number;
  response_time_count: number;
  total_trip_time: number;
  trip_time_count: number;
}

export function computeDriverStats(rides: RideRequest[], drivers: { id: number; last_name: string }[]): DriverStat[] {
  const map = new Map<number, DriverAccumulator>();

  for (const driver of drivers) {
    map.set(driver.id, {
      driver_id: driver.id,
      driver_name: `${driver.last_name || ''}`.trim() || `Driver ${driver.id}`,
      total_rides: 0, total_rating: 0, rating_count: 0,
      total_response_time: 0, response_time_count: 0,
      total_trip_time: 0, trip_time_count: 0,
    });
  }

  for (const ride of rides) {
    if (!ride.driver_id) continue;
    const acc = map.get(ride.driver_id);
    if (!acc) continue;
    acc.total_rides++;
    if (ride.rating != null) { acc.total_rating += ride.rating; acc.rating_count++; }
    if (ride.assigned_timestamp && ride.timestamp) {
      const assignedMs = new Date(ride.assigned_timestamp).getTime();
      const requestMs = typeof ride.timestamp === 'number' ? ride.timestamp : new Date(ride.timestamp).getTime();
      if (!isNaN(assignedMs) && !isNaN(requestMs)) {
        const rt = assignedMs - requestMs;
        if (rt > 0) { acc.total_response_time += rt; acc.response_time_count++; }
      }
    }
    if (ride.drop_timestamp && ride.pick_timestamp) {
      const dropMs = new Date(ride.drop_timestamp).getTime();
      const pickMs = new Date(ride.pick_timestamp).getTime();
      if (!isNaN(dropMs) && !isNaN(pickMs)) {
        const tt = dropMs - pickMs;
        if (tt > 0) { acc.total_trip_time += tt; acc.trip_time_count++; }
      }
    }
  }

  return Array.from(map.values())
    .map((acc): DriverStat => {
      const avg_rating = acc.rating_count > 0 ? acc.total_rating / acc.rating_count : 0;
      const avg_response_time = acc.response_time_count > 0 ? acc.total_response_time / acc.response_time_count : 0;
      const avg_trip_time = acc.trip_time_count > 0 ? acc.total_trip_time / acc.trip_time_count : 0;
      const nRides = Math.min(acc.total_rides / 50, 1) * 100;
      const nRating = avg_rating * 20;
      const nResponse = avg_response_time > 0 ? Math.max(0, 100 - (avg_response_time / 60000) * 10) : 50;
      const nTrip = avg_trip_time > 0 ? Math.max(0, 100 - (avg_trip_time / 600000) * 5) : 50;
      return {
        driver_id: acc.driver_id,
        driver_name: acc.driver_name,
        total_rides: acc.total_rides,
        avg_rating, rating_count: acc.rating_count,
        avg_response_time, avg_trip_time,
        performance_score: nRides * 0.4 + nRating * 0.3 + nResponse * 0.2 + nTrip * 0.1,
      };
    })
    .sort((a, b) => b.performance_score - a.performance_score);
}
