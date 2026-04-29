// Pure geometry utilities extracted from useBuggyLocation.ts to keep that file ≤100 lines.
import type { Location } from '../../../../types';

const EARTH_RADIUS_KM = 6371;
const MAX_RESORT_DISTANCE_M = 75;

/** Haversine distance between two GPS coordinates, in metres. */
export const haversineMetres = (
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number => {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 1000;
};

/** Return the resort Location nearest to the given GPS fix, or null if beyond MAX_RESORT_DISTANCE_M. */
export const findNearestLocation = (
  latitude: number,
  longitude: number,
  locations: Location[],
): Location | null => {
  const valid = locations.filter((l) => l.lat && l.lng);
  let nearest: Location | null = null;
  let minDist = Infinity;
  for (const loc of valid) {
    const d = haversineMetres(latitude, longitude, loc.lat!, loc.lng!);
    if (d < minDist) { minDist = d; nearest = loc; }
  }
  return minDist <= MAX_RESORT_DISTANCE_M ? nearest : null;
};
