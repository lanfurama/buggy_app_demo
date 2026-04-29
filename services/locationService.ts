import { Location } from '../types';
import { RESORT_CENTER } from '../constants';

type Coord = { lat: number; lng: number };

/**
 * Calculate distance between two GPS coordinates using Haversine formula.
 * Supports both 4-number and 2-object signatures so all callers (driver/reception/guest)
 * can use a single shared implementation.
 * @returns Distance in meters
 */
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number;
export function calculateDistance(a: Coord, b: Coord): number;
export function calculateDistance(
  arg1: number | Coord,
  arg2: number | Coord,
  arg3?: number,
  arg4?: number
): number {
  let lat1: number, lng1: number, lat2: number, lng2: number;
  if (typeof arg1 === 'object') {
    lat1 = arg1.lat;
    lng1 = arg1.lng;
    lat2 = (arg2 as Coord).lat;
    lng2 = (arg2 as Coord).lng;
  } else {
    lat1 = arg1;
    lng1 = arg2 as number;
    lat2 = arg3 as number;
    lng2 = arg4 as number;
  }

  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in meters
}

/**
 * Resolve location coordinates from a location name.
 * Handles: GPS:lat,lng strings, "Near {name}" prefix, exact name match,
 * partial name match, and Villa/Room number fallback.
 * @returns Coordinates or null if not found
 */
export const resolveLocationCoordinates = (
  locationName: string,
  locations: Location[]
): Coord | null => {
  if (!locationName || locationName === 'Unknown Location') return null;

  // GPS: prefix → parse coordinates directly
  if (locationName.startsWith('GPS:')) {
    const parts = locationName.replace('GPS:', '').split(',');
    if (parts.length === 2) {
      const lat = parseFloat(parts[0].trim());
      const lng = parseFloat(parts[1].trim());
      if (!isNaN(lat) && !isNaN(lng)) {
        return { lat, lng };
      }
    }
  }

  // Strip "Near " prefix used by driver-location heuristics
  const cleanName = locationName.replace(/^Near\s+/i, '').trim();
  const lowerClean = cleanName.toLowerCase();

  // Exact match
  let loc = locations.find((l) => lowerClean === l.name.toLowerCase().trim());

  // Partial match
  if (!loc) {
    loc = locations.find(
      (l) =>
        lowerClean.includes(l.name.toLowerCase()) ||
        l.name.toLowerCase().includes(lowerClean)
    );
  }

  // Villa/Room number fallback (e.g. "Room 101" → "Villa 101")
  if (!loc && (lowerClean.includes('room') || lowerClean.includes('villa'))) {
    const roomMatch = cleanName.match(/\d+/);
    if (roomMatch) {
      const roomNum = roomMatch[0];
      loc = locations.find(
        (l) =>
          l.name.includes(roomNum) &&
          (l.name.toLowerCase().includes('villa') || l.type === 'VILLA')
      );
      // Don't fall through to a generic "first villa" — return null so caller
      // can pick a sensible default (e.g. Resort Center) instead of snapping
      // every unmatched room to the same villa.
      if (!loc) return null;
    }
  }

  if (loc) {
    return { lat: loc.lat, lng: loc.lng };
  }

  return null;
};

/**
 * Get position on map as percentage (for mini-map display).
 */
export const getMapPosition = (
  lat: number,
  lng: number,
  bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number }
): { top: string; left: string } => {
  const { minLat, maxLat, minLng, maxLng } = bounds;
  const latRange = maxLat - minLat;
  const lngRange = maxLng - minLng;
  const y = ((maxLat - lat) / latRange) * 100;
  const x = ((lng - minLng) / lngRange) * 100;
  return {
    top: `${Math.max(5, Math.min(95, y))}%`,
    left: `${Math.max(5, Math.min(95, x))}%`,
  };
};

/**
 * Calculate ETA (Estimated Time of Arrival) in minutes based on distance
 * Assumes average buggy speed of 15 km/h (4.17 m/s) in resort
 * Adds 1 minute buffer for parking/stopping
 * @param distanceMeters Distance in meters
 * @returns ETA in minutes (rounded up)
 */
export const calculateETA = (distanceMeters: number): number => {
  // Average buggy speed in resort: 15 km/h = 4.17 m/s
  const AVERAGE_SPEED_MPS = 4.17;
  // Buffer time for parking, stopping, etc. (in seconds)
  const BUFFER_SECONDS = 60;

  // Calculate time in seconds
  const timeSeconds = distanceMeters / AVERAGE_SPEED_MPS + BUFFER_SECONDS;

  // Convert to minutes and round up
  const etaMinutes = Math.ceil(timeSeconds / 60);

  // Minimum 1 minute, maximum 30 minutes (safety limit)
  return Math.max(1, Math.min(etaMinutes, 30));
};

/**
 * Calculate ETA from driver location to pickup location
 * @param driverLat Driver's current latitude
 * @param driverLng Driver's current longitude
 * @param pickupLocationName Pickup location name
 * @param locations Array of known locations
 * @returns ETA in minutes, or null if cannot calculate
 */
export const calculateETAFromDriverToPickup = (
  driverLat: number | undefined,
  driverLng: number | undefined,
  pickupLocationName: string,
  locations: Location[]
): number | null => {
  // Need driver GPS coordinates
  if (driverLat === undefined || driverLng === undefined) {
    return null;
  }

  // Resolve pickup location coordinates
  const pickupCoords = resolveLocationCoordinates(pickupLocationName, locations);
  if (!pickupCoords) {
    return null;
  }

  // Calculate distance
  const distance = calculateDistance(
    driverLat,
    driverLng,
    pickupCoords.lat,
    pickupCoords.lng
  );

  // Calculate ETA
  return calculateETA(distance);
};

/**
 * Get driver's current coordinates
 * @param driver Driver object with location info
 * @param locations Array of known locations
 * @returns Driver coordinates or null
 */
export const getDriverCoordinates = (
  driver: {
    currentLat?: number;
    currentLng?: number;
    currentLocation?: string;
  },
  locations: Location[]
): { lat: number; lng: number } | null => {
  // Priority 1: Use GPS coordinates from database
  if (driver.currentLat !== undefined && driver.currentLng !== undefined) {
    return { lat: driver.currentLat, lng: driver.currentLng };
  }

  // Priority 2: Parse from location string
  if (driver.currentLocation) {
    const coords = resolveLocationCoordinates(driver.currentLocation, locations);
    if (coords) {
      return coords;
    }
  }

  return null;
};

