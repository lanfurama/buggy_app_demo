import type { User, RideRequest, Location } from '../types';
import { calculateDriverETA } from './driverETACalculator';

export interface DriverCandidate {
    driver: User;
    distance: number; // in meters
    estimatedArrival: number; // in minutes
    score: number; // overall scoring 0-100
    vehicleInfo?: {
        vehicle_id: string;
        vehicle_number: string;
        capacity: number;
        type: string;
    };
}

export interface DriverSelectionCriteria {
    maxDistance?: number; // Maximum distance in km (default: 2km)
    preferredMaxDistance?: number; // Preferred max distance in km (default: 1km)
    maxDrivers?: number; // Maximum drivers to return (default: 5)
    includeRating?: boolean; // Include driver rating in scoring (default: true)
    includeBusyness?: boolean; // Include driver recent activity (default: true)
    prioritizeProximity?: boolean; // Heavily weight proximity (default: true)
}

const DEFAULT_CRITERIA: Required<DriverSelectionCriteria> = {
    maxDistance: 2.0, // 2km max for resort
    preferredMaxDistance: 1.0, // 1km preferred
    maxDrivers: 5,
    includeRating: true,
    includeBusyness: true,
    prioritizeProximity: true,
};

/**
 * Advanced Haversine distance calculation with Earth radius
 */
export function calculatePreciseDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
): number {
    const R = 6371000; // Earth radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const aRaw = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const a = Math.min(1, Math.max(0, aRaw)); // Clamp to prevent NaN from floating point errors
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
}

/**
 * Calculate estimated arrival time based on distance and resort conditions
 */
export function calculateEstimatedArrival(distanceMeters: number): number {
    // Resort buggy speeds: 
    // - Close range (0-200m): 2 minutes (walking + prep)
    // - Medium range (200-1000m): 3-6 minutes (driving through resort)
    // - Long range (1000m+): 6-12 minutes (cross resort)
    
    if (distanceMeters <= 200) {
        return 2;
    } else if (distanceMeters <= 1000) {
        // 5 km/h average speed in resort + base time
        return Math.max(3, Math.ceil(distanceMeters / 1000 * 12) + 1);
    } else {
        // Slower through distant areas
        return Math.max(6, Math.ceil(distanceMeters / 1000 * 15) + 2);
    }
}

/**
 * Calculate driver score based on multiple factors
 */
export function calculateDriverScore(
    driver: User,
    distance: number,
    criteria: Required<DriverSelectionCriteria>
): number {
    let score = 0;
    const maxScore = 100;

    // 1. Proximity Score (40-60% of total score)
    const proximityWeight = criteria.prioritizeProximity ? 0.6 : 0.4;
    const distanceKm = distance / 1000;
    
    let proximityScore: number;
    if (distanceKm <= criteria.preferredMaxDistance) {
        // Perfect score within preferred distance
        proximityScore = 100 - (distanceKm / criteria.preferredMaxDistance * 20);
    } else {
        // Declining score beyond preferred distance
        const excessDistance = distanceKm - criteria.preferredMaxDistance;
        const maxExcess = criteria.maxDistance - criteria.preferredMaxDistance;
        proximityScore = 80 - (excessDistance / maxExcess * 80);
    }
    
    score += proximityScore * proximityWeight;

    // 2. Driver Rating Score (20% of total score)
    if (criteria.includeRating) {
        const rating = driver.rating || 5; // Default to 5 if no rating
        const ratingScore = (rating / 5) * 100; // Convert 0-5 rating to 0-100
        score += ratingScore * 0.2;
    } else {
        score += 100 * 0.2; // Default perfect rating score
    }

    // 3. Driver Activity/Availability Score (20% of total score)
    if (criteria.includeBusyness) {
        let activityScore = 100; // Start with perfect score
        
        // Check how recent the driver's last location update was
        if (driver.updatedAt) {
            const lastUpdateMinutes = (Date.now() - new Date(driver.updatedAt).getTime()) / 60000;
            if (lastUpdateMinutes > 10) {
                activityScore -= 30; // Penalize stale location
            } else if (lastUpdateMinutes > 5) {
                activityScore -= 15; // Minor penalty for somewhat stale location
            }
        }

        // TODO: Check if driver has been very active recently (many completed rides)
        // This could indicate fatigue, but for now we assume freshness is good
        
        score += activityScore * 0.2;
    } else {
        score += 100 * 0.2; // Default perfect activity score
    }

    return Math.min(maxScore, Math.max(0, score));
}

/**
 * Get pickup location coordinates from locations array
 */
export function getPickupCoordinates(
    pickupLocationName: string,
    locations: Location[]
): { lat: number; lng: number } | null {
    const location = locations.find(loc => 
        loc.name === pickupLocationName || 
        loc.id === pickupLocationName
    );
    
    if (location && location.lat && location.lng) {
        return { lat: location.lat, lng: location.lng };
    }
    
    return null;
}

/**
 * Main algorithm: Find nearest available drivers with advanced scoring
 */
export async function findNearestAvailableDrivers(
    pickupLocation: string,
    availableDrivers: User[],
    locations: Location[],
    criteria: Partial<DriverSelectionCriteria> = {}
): Promise<DriverCandidate[]> {
    const config = { ...DEFAULT_CRITERIA, ...criteria };
    
    // Get pickup coordinates
    const pickupCoords = getPickupCoordinates(pickupLocation, locations);
    if (!pickupCoords) {
        throw new Error(`Cannot find coordinates for pickup location: ${pickupLocation}`);
    }

    const candidates: DriverCandidate[] = [];

    for (const driver of availableDrivers) {
        // Validate driver has location
        if (!driver.currentLat || !driver.currentLng) {
            continue;
        }

        // Check if driver has recent location update (within 10 minutes)
        if (driver.updatedAt) {
            const lastUpdateMinutes = (Date.now() - new Date(driver.updatedAt).getTime()) / 60000;
            if (lastUpdateMinutes > 10) {
                continue; // Skip drivers with stale locations
            }
        }

        // Calculate distance
        const distance = calculatePreciseDistance(
            pickupCoords.lat,
            pickupCoords.lng,
            driver.currentLat,
            driver.currentLng
        );

        const distanceKm = distance / 1000;

        // Skip if too far
        if (distanceKm > config.maxDistance) {
            continue;
        }

        // Calculate accurate ETA using advanced algorithm
        const etaResult = calculateDriverETA(
            pickupLocation,
            '', // destination not needed for pickup ETA
            driver.currentLat,
            driver.currentLng,
            locations,
            {
                currentHour: new Date().getHours(),
                includePickupDelay: true
            }
        );
        
        const estimatedArrival = etaResult.estimatedArrival;

        // Calculate overall score (incorporating ETA confidence)
        let score = calculateDriverScore(driver, distance, config);
        
        // Boost score based on ETA confidence
        score = score * (0.7 + 0.3 * etaResult.confidence);

        candidates.push({
            driver,
            distance,
            estimatedArrival,
            score,
        });
    }

    // Sort by score (highest first), then by distance (closest first)
    candidates.sort((a, b) => {
        if (Math.abs(a.score - b.score) < 1) {
            // If scores are very close, prefer closer distance
            return a.distance - b.distance;
        }
        return b.score - a.score;
    });

    // Return top candidates
    return candidates.slice(0, config.maxDrivers);
}

/**
 * Smart driver auto-assignment logic
 * Similar to Grab's automatic assignment for high-confidence matches
 */
export function shouldAutoAssignDriver(
    candidates: DriverCandidate[],
    autoAssignThreshold: number = 85
): DriverCandidate | null {
    if (candidates.length === 0) {
        return null;
    }

    const bestCandidate = candidates[0];
    
    // Auto-assign if:
    // 1. Score is above threshold
    // 2. Distance is within 500 meters
    // 3. ETA is under 5 minutes
    if (
        bestCandidate.score >= autoAssignThreshold &&
        bestCandidate.distance <= 500 &&
        bestCandidate.estimatedArrival <= 5
    ) {
        return bestCandidate;
    }

    return null;
}

/**
 * Debug function to explain driver scoring
 */
export function explainDriverScore(
    driver: User,
    distance: number,
    criteria: Required<DriverSelectionCriteria>
): string {
    const distanceKm = distance / 1000;
    const proximityWeight = criteria.prioritizeProximity ? 0.6 : 0.4;
    
    let explanation = `Driver Scoring for ${driver.lastName || driver.id}:\n`;
    explanation += `Distance: ${distanceKm.toFixed(2)}km\n`;
    
    // Proximity score
    let proximityScore: number;
    if (distanceKm <= criteria.preferredMaxDistance) {
        proximityScore = 100 - (distanceKm / criteria.preferredMaxDistance * 20);
        explanation += `Proximity: ${proximityScore.toFixed(1)}/100 (within preferred range)\n`;
    } else {
        const excessDistance = distanceKm - criteria.preferredMaxDistance;
        const maxExcess = criteria.maxDistance - criteria.preferredMaxDistance;
        proximityScore = 80 - (excessDistance / maxExcess * 80);
        explanation += `Proximity: ${proximityScore.toFixed(1)}/100 (beyond preferred range)\n`;
    }
    
    // Rating score
    const rating = driver.rating || 5;
    const ratingScore = (rating / 5) * 100;
    explanation += `Rating: ${ratingScore.toFixed(1)}/100 (${rating}/5 stars)\n`;
    
    // Activity score
    let activityScore = 100;
    if (driver.updatedAt) {
        const lastUpdateMinutes = (Date.now() - new Date(driver.updatedAt).getTime()) / 60000;
        if (lastUpdateMinutes > 10) {
            activityScore -= 30;
        } else if (lastUpdateMinutes > 5) {
            activityScore -= 15;
        }
        explanation += `Activity: ${activityScore.toFixed(1)}/100 (updated ${lastUpdateMinutes.toFixed(1)}min ago)\n`;
    }
    
    const totalScore = proximityScore * proximityWeight + ratingScore * 0.2 + activityScore * 0.2;
    explanation += `Total Score: ${totalScore.toFixed(1)}/100`;
    
    return explanation;
}