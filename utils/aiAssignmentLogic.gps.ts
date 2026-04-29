
import type { User, RideRequest, BuggyStatus, Location } from '../types';
import { 
    findNearestAvailableDrivers, 
    calculatePreciseDistance, 
    shouldAutoAssignDriver,
    type DriverCandidate 
} from './nearestDriverAlgorithm';

// HÀM TÍNH KHOẢNG CÁCH GPS (HAVERSINE FORMULA) - ĐƠN VỊ MÉT
export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    return calculatePreciseDistance(lat1, lon1, lat2, lon2);
}

// LOGIC KIỂM TRA GỘP CHUYẾN (POOLING) - Improved with better threshold
export function isPoolingOpportunity(
    ride1: RideRequest, 
    ride2: RideRequest, 
    locations: Location[],
    thresholdMeters: number = 100 // Reduced from 150m to 100m for better accuracy
): boolean {
    const loc1 = locations.find(l => l.name === ride1.pickup);
    const loc2 = locations.find(l => l.name === ride2.pickup);
    
    if (!loc1 || !loc2 || !loc1.lat || !loc1.lng || !loc2.lat || !loc2.lng) return false;
    
    // Check if pickup points are close and same destination
    const pickupDistance = calculateDistance(loc1.lat, loc1.lng, loc2.lat, loc2.lng);
    const sameDestination = ride1.destination === ride2.destination;
    const withinTimeWindow = Math.abs((ride1.timestamp || 0) - (ride2.timestamp || 0)) <= 300000; // 5 minutes
    
    return pickupDistance <= thresholdMeters && sameDestination && withinTimeWindow;
}

// NEW: Smart driver assignment using advanced algorithm
export async function assignOptimalDriver(
    rideRequest: RideRequest,
    availableDrivers: User[],
    locations: Location[]
): Promise<{
    success: boolean;
    assignedDriver?: DriverCandidate;
    allCandidates?: DriverCandidate[];
    autoAssigned?: boolean;
    reason?: string;
}> {
    try {
        // Find nearest drivers using advanced algorithm
        const candidates = await findNearestAvailableDrivers(
            rideRequest.pickup,
            availableDrivers,
            locations,
            {
                maxDistance: 2.0, // 2km max for resort
                preferredMaxDistance: 0.8, // 800m preferred
                maxDrivers: 5,
                prioritizeProximity: true
            }
        );

        if (candidates.length === 0) {
            return {
                success: false,
                reason: 'No available drivers found within range'
            };
        }

        // Check for auto-assignment (Grab-style)
        const autoAssignCandidate = shouldAutoAssignDriver(candidates, 85);
        
        if (autoAssignCandidate) {
            return {
                success: true,
                assignedDriver: autoAssignCandidate,
                allCandidates: candidates,
                autoAssigned: true,
                reason: 'Auto-assigned optimal driver'
            };
        }

        // Return best candidate for manual confirmation
        return {
            success: true,
            assignedDriver: candidates[0],
            allCandidates: candidates,
            autoAssigned: false,
            reason: 'Best driver candidate found'
        };

    } catch (error) {
        return {
            success: false,
            reason: `Assignment error: ${error instanceof Error ? error.message : 'Unknown error'}`
        };
    }
}

// NEW: Check if driver is optimally positioned for pickup
export function isDriverOptimallyPositioned(
    driver: User,
    pickupLocation: string,
    locations: Location[]
): boolean {
    if (!driver.currentLat || !driver.currentLng) return false;

    const pickup = locations.find(l => l.name === pickupLocation || l.id === pickupLocation);
    if (!pickup || !pickup.lat || !pickup.lng) return false;

    const distance = calculateDistance(
        driver.currentLat,
        driver.currentLng,
        pickup.lat,
        pickup.lng
    );

    // Consider optimal if within 300m and updated location recently
    const recentUpdate = driver.updatedAt && 
        (Date.now() - new Date(driver.updatedAt).getTime()) <= 300000; // 5 minutes

    return distance <= 300 && recentUpdate;
}
