import type { Location } from '../types';
import { calculatePreciseDistance } from './nearestDriverAlgorithm';

export interface ETACalculationResult {
    estimatedArrival: number; // in minutes
    distance: number; // in meters
    routeType: 'direct' | 'resort_path' | 'complex';
    confidence: number; // 0-1 score
    factors: {
        baseTime: number;
        trafficDelay: number;
        weatherDelay: number;
    };
}

export interface ETACalculationOptions {
    currentHour?: number; // 0-23, for traffic estimation
    weather?: 'clear' | 'rain' | 'heavy_rain';
    vehicleType?: 'golf_cart' | 'buggy' | 'mini_van';
    rushHour?: boolean;
    includePickupDelay?: boolean; // Time to actually start moving
}

const DEFAULT_OPTIONS: Omit<Required<ETACalculationOptions>, 'currentHour'> & { currentHour?: number } = {
    weather: 'clear',
    vehicleType: 'golf_cart',
    rushHour: false,
    includePickupDelay: true,
};

/**
 * Resort-specific speed profiles
 */
const SPEED_PROFILES = {
    // Base speeds in km/h for different vehicle types
    vehicleSpeeds: {
        golf_cart: 12, // 12 km/h average in resort
        buggy: 15,     // 15 km/h for resort buggy
        mini_van: 20,  // 20 km/h for larger vehicles
    },

    // Time-based traffic modifiers (resort has peak hours)
    trafficModifiers: {
        earlyMorning: { hours: [6, 7, 8], modifier: 0.9 },      // Breakfast rush
        morning: { hours: [9, 10, 11], modifier: 1.0 },         // Normal
        lunch: { hours: [12, 13], modifier: 0.8 },              // Lunch traffic
        afternoon: { hours: [14, 15, 16, 17], modifier: 1.0 },  // Normal
        dinner: { hours: [18, 19, 20], modifier: 0.7 },         // Dinner rush
        evening: { hours: [21, 22, 23], modifier: 1.1 },        // Light traffic
        night: { hours: [0, 1, 2, 3, 4, 5], modifier: 1.2 },    // Very light
    },
};

/**
 * Calculate route complexity based on pickup/destination types
 */
function calculateRouteComplexity(
    pickupLocation: string,
    destinationLocation: string,
    locations: Location[]
): 'direct' | 'resort_path' | 'complex' {
    const pickup = locations.find(l => l.name === pickupLocation || l.id === pickupLocation);
    const destination = locations.find(l => l.name === destinationLocation || l.id === destinationLocation);
    
    if (!pickup || !destination) return 'complex';
    
    // Direct routes (villa to villa, or very close locations)
    const distance = pickup.lat && pickup.lng && destination.lat && destination.lng
        ? calculatePreciseDistance(pickup.lat, pickup.lng, destination.lat, destination.lng)
        : 1000;
    
    if (distance < 300) return 'direct';
    
    // Check if both are main locations (easier to navigate)
    const mainLocations = ['Main Lobby', 'Asian Civic Center', 'International Convention Palace', 'Beach Access'];
    const pickupIsMain = mainLocations.includes(pickup.name);
    const destIsMain = mainLocations.includes(destination.name);
    
    if (pickupIsMain && destIsMain) return 'resort_path';
    if (pickupIsMain || destIsMain) return 'resort_path';
    
    return 'complex';
}

/**
 * Get traffic modifier based on current hour
 */
function getTrafficModifier(hour: number): number {
    for (const [_, profile] of Object.entries(SPEED_PROFILES.trafficModifiers)) {
        if (profile.hours.includes(hour)) {
            return profile.modifier;
        }
    }
    return 1.0; // fallback
}

/**
 * Calculate weather delay
 */
function getWeatherModifier(weather: string): number {
    switch (weather) {
        case 'clear': return 1.0;
        case 'rain': return 0.8;      // 20% slower
        case 'heavy_rain': return 0.6; // 40% slower
        default: return 1.0;
    }
}

/**
 * Main ETA calculation function with resort-specific logic
 */
export function calculateDriverETA(
    pickupLocation: string,
    destinationLocation: string,
    driverLat: number,
    driverLng: number,
    locations: Location[],
    options: Partial<ETACalculationOptions> = {}
): ETACalculationResult {
    const config = { ...DEFAULT_OPTIONS, currentHour: new Date().getHours(), ...options };
    
    // Find pickup coordinates
    const pickup = locations.find(l => l.name === pickupLocation || l.id === pickupLocation);
    if (!pickup || !pickup.lat || !pickup.lng) {
        return {
            estimatedArrival: 10, // fallback 10 minutes
            distance: 1000,
            routeType: 'complex',
            confidence: 0.3,
            factors: {
                baseTime: 10,
                trafficDelay: 0,
                weatherDelay: 0,
            },
        };
    }
    
    // Calculate distance from driver to pickup
    const distance = calculatePreciseDistance(driverLat, driverLng, pickup.lat, pickup.lng);
    
    // Determine route complexity
    const routeType = calculateRouteComplexity(pickupLocation, destinationLocation, locations);
    
    // Get base speed for vehicle type
    const baseSpeed = SPEED_PROFILES.vehicleSpeeds[config.vehicleType];
    
    // Apply modifiers
    const trafficModifier = getTrafficModifier(config.currentHour);
    const weatherModifier = getWeatherModifier(config.weather);

    // Calculate effective speed (guard against zero/negative from extreme modifier combinations)
    let effectiveSpeed = baseSpeed * trafficModifier * weatherModifier;
    if (effectiveSpeed <= 0) effectiveSpeed = 1; // Minimum 1 km/h fallback
    
    // Route complexity adjustment
    switch (routeType) {
        case 'direct':
            effectiveSpeed *= 1.0; // No penalty
            break;
        case 'resort_path':
            effectiveSpeed *= 0.9; // 10% slower for navigation
            break;
        case 'complex':
            effectiveSpeed *= 0.75; // 25% slower for complex routes
            break;
    }
    
    // Calculate base travel time
    const travelTimeHours = (distance / 1000) / effectiveSpeed;
    let travelTimeMinutes = travelTimeHours * 60;
    
    // Add pickup delay (time to actually start moving)
    let pickupDelay = 0;
    if (config.includePickupDelay) {
        pickupDelay = distance < 100 ? 0.5 : 1; // 30s if very close, 1min otherwise
        travelTimeMinutes += pickupDelay;
    }
    
    // Minimum time constraints
    if (distance < 100) {
        travelTimeMinutes = Math.max(travelTimeMinutes, 1); // Min 1 minute if very close
    } else if (distance < 300) {
        travelTimeMinutes = Math.max(travelTimeMinutes, 2); // Min 2 minutes if close
    } else {
        travelTimeMinutes = Math.max(travelTimeMinutes, 3); // Min 3 minutes otherwise
    }
    
    // Maximum reasonable time (20 minutes for any resort trip)
    travelTimeMinutes = Math.min(travelTimeMinutes, 20);
    
    // Calculate confidence based on data quality
    let confidence = 0.8; // Start with high confidence
    
    // Reduce confidence for edge cases
    if (distance > 3000) confidence -= 0.2; // Very far
    if (routeType === 'complex') confidence -= 0.1; // Complex route
    if (config.weather !== 'clear') confidence -= 0.1; // Bad weather
    
    confidence = Math.max(0.3, Math.min(1.0, confidence)); // Clamp between 0.3-1.0
    
    return {
        estimatedArrival: Math.round(travelTimeMinutes),
        distance: Math.round(distance),
        routeType,
        confidence,
        factors: {
            baseTime: Math.round(travelTimeMinutes - pickupDelay),
            trafficDelay: Math.round((1 - trafficModifier) * travelTimeMinutes),
            weatherDelay: Math.round((1 - weatherModifier) * travelTimeMinutes),
        },
    };
}

/**
 * Calculate ETA for multiple drivers and rank them
 */
export function calculateETAForMultipleDrivers(
    pickupLocation: string,
    destinationLocation: string,
    drivers: Array<{
        id: string;
        lat: number;
        lng: number;
        vehicleType?: string;
    }>,
    locations: Location[],
    options: Partial<ETACalculationOptions> = {}
): Array<{
    driverId: string;
    eta: ETACalculationResult;
    rank: number;
}> {
    const results = drivers.map(driver => ({
        driverId: driver.id,
        eta: calculateDriverETA(
            pickupLocation,
            destinationLocation,
            driver.lat,
            driver.lng,
            locations,
            {
                ...options,
                vehicleType: driver.vehicleType as any || 'golf_cart',
            }
        ),
        rank: 0,
    }));
    
    // Sort by ETA (ascending) with confidence as tiebreaker
    results.sort((a, b) => {
        if (Math.abs(a.eta.estimatedArrival - b.eta.estimatedArrival) <= 1) {
            // If ETAs are very close, prefer higher confidence
            return b.eta.confidence - a.eta.confidence;
        }
        return a.eta.estimatedArrival - b.eta.estimatedArrival;
    });
    
    // Assign ranks
    results.forEach((result, index) => {
        result.rank = index + 1;
    });
    
    return results;
}

/**
 * Update ETA dynamically as driver moves
 */
export function updateETAProgress(
    originalETA: ETACalculationResult,
    timeSinceStart: number, // minutes
    currentProgress: number // 0-1 completion percentage
): ETACalculationResult {
    const remainingProgress = Math.max(0, 1 - currentProgress);
    const originalTime = originalETA.estimatedArrival;
    
    // Calculate new ETA based on actual progress
    let newETA: number;
    
    if (currentProgress === 0) {
        // Haven't started yet - use original ETA
        newETA = Math.max(0, originalTime - timeSinceStart);
    } else if (currentProgress >= 1) {
        // Completed
        newETA = 0;
    } else if (timeSinceStart <= 0) {
        // Just started, no time elapsed yet - use original ETA
        newETA = Math.max(0, originalTime);
    } else {
        // In progress - estimate based on current speed
        const actualSpeedRatio = currentProgress / timeSinceStart;
        const remainingTime = remainingProgress / actualSpeedRatio;
        newETA = Math.round(remainingTime);
    }
    
    // Adjust confidence based on how accurate the prediction has been
    let newConfidence = originalETA.confidence;
    if (timeSinceStart > 0) {
        const predictionAccuracy = 1 - Math.abs(timeSinceStart - (originalTime * currentProgress)) / originalTime;
        newConfidence = (originalETA.confidence + predictionAccuracy) / 2;
    }
    
    return {
        ...originalETA,
        estimatedArrival: newETA,
        confidence: Math.max(0.3, Math.min(1.0, newConfidence)),
    };
}