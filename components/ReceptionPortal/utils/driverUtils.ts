import { User, RideRequest, BuggyStatus, Location } from "../../../types";
import { RESORT_CENTER } from "../../../constants";
import { calculateDistance } from "./locationUtils";

/**
 * Get driver's current or expected location
 * Returns location name or GPS coordinates
 */
export const getDriverLocation = (
    driver: User,
    rides: RideRequest[],
    locations: Location[]
): string => {
    const driverIdStr = driver.id ? String(driver.id) : "";

    // Check if driver has an active ride
    const driverActiveRides = rides.filter((r) => {
        const rideDriverId = r.driverId ? String(r.driverId) : "";
        return (
            rideDriverId === driverIdStr &&
            (r.status === BuggyStatus.ASSIGNED ||
                r.status === BuggyStatus.ARRIVING ||
                r.status === BuggyStatus.ON_TRIP)
        );
    });

    if (driverActiveRides.length > 0) {
        const ride = driverActiveRides[0];
        // Driver is busy - be more specific about where they are
        if (ride.status === BuggyStatus.ON_TRIP) {
            return ride.destination;
        } else {
            // ASSIGNED or ARRIVING - they are either at or going to the pickup
            return ride.pickup;
        }
    }

    // Driver is available - check if we have GPS coordinates from database
    if (driver.currentLat !== undefined && driver.currentLat !== null &&
        driver.currentLng !== undefined && driver.currentLng !== null) {
        const driverLat = Number(driver.currentLat);
        const driverLng = Number(driver.currentLng);
        if (isNaN(driverLat) || isNaN(driverLng)) {
            return "Resort Center";
        }

        // Find nearest location to driver's GPS coordinates
        if (locations.length === 0) {
            return `GPS: ${driverLat.toFixed(6)}, ${driverLng.toFixed(6)}`;
        }

        let nearestLocation = locations[0];
        let minDistanceMeters = Infinity;

        locations.forEach((loc) => {
            if (loc.lat == null || loc.lng == null) return;
            const dist = calculateDistance(
                { lat: driverLat, lng: driverLng },
                { lat: loc.lat, lng: loc.lng }
            );
            if (dist < minDistanceMeters) {
                minDistanceMeters = dist;
                nearestLocation = loc;
            }
        });

        // If within 100 meters of a known location, show location name
        if (minDistanceMeters < 100) {
            return `Near ${nearestLocation.name}`;
        } else {
            // Show GPS coordinates if not near any known location
            return `GPS: ${driverLat.toFixed(6)}, ${driverLng.toFixed(6)}`;
        }
    }

    // Idle and no GPS: Don't pick a random location, just return Resort Center or Unknown
    return "Resort Center";
};

/**
 * Resolve driver coordinates for map view
 * Returns lat/lng coordinates for displaying driver on map
 */
export const resolveDriverCoordinates = (
    driver: User,
    rides: RideRequest[],
    locations: Location[],
    resolveLocationCoordinates: (locationName: string) => { lat: number; lng: number } | null
): { lat: number; lng: number } => {
    // Priority 1: Use GPS coordinates from database if available
    // Also check for null values which can come from API
    if (driver.currentLat !== undefined && driver.currentLat !== null &&
        driver.currentLng !== undefined && driver.currentLng !== null) {
        const lat = Number(driver.currentLat);
        const lng = Number(driver.currentLng);
        if (!isNaN(lat) && !isNaN(lng)) {
            return { lat, lng };
        }
    }

    // Priority 2: Parse GPS from location string
    const locationName = getDriverLocation(driver, rides, locations);
    if (locationName.startsWith("GPS:")) {
        const parts = locationName.replace("GPS:", "").split(",");
        if (parts.length === 2) {
            const lat = parseFloat(parts[0].trim());
            const lng = parseFloat(parts[1].trim());
            if (!isNaN(lat) && !isNaN(lng)) {
                return { lat, lng };
            }
        }
    }

    // Priority 3: Find location by name
    const coords = resolveLocationCoordinates(locationName);
    if (coords) {
        return coords;
    }

    // Fallback: Resort center (deterministic offset based on driver ID)
    const driverIdStr = driver.id ? String(driver.id) : '0';
    const hash = Array.from(driverIdStr).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const offsetLat = ((hash % 40) - 20) * 0.00001;
    const offsetLng = (((hash * 7) % 40) - 20) * 0.00001;
    return {
        lat: RESORT_CENTER.lat + offsetLat,
        lng: RESORT_CENTER.lng + offsetLng,
    };
};
