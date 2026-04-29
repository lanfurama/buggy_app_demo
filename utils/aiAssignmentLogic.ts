/**
 * AI Assignment Logic - Enhanced for White-labeling & Multi-resort optimization
 */

import type { User, RideRequest, BuggyStatus } from '../types';

// --- BỘ THAM SỐ CẤU HÌNH ĐIỀU PHỐI (WHITE-LABEL CONFIG) ---
export interface DispatchConfig {
    costUnavailableSchedule: number;
    costAvailableDriver: number;
    costOfflineDriver: number;
    costBusyJustStarted: number;
    costBusyGettingClose: number;
    costBusyNearCompletionBase: number;
    waitTimeBonusPerSecond: number;
    chainTripDistanceThreshold: number;
    chainTripBonus: number;
}

// Giá trị mặc định (Default Values) - Khớp với cấu hình ban đầu của Furama
export const DEFAULT_DISPATCH_CONFIG: DispatchConfig = {
    costUnavailableSchedule: 10_000_000,
    costAvailableDriver: 5_000,
    costOfflineDriver: 100_000,
    costBusyJustStarted: 8_000,
    costBusyGettingClose: 2_000,
    costBusyNearCompletionBase: 1_000,
    waitTimeBonusPerSecond: 10,
    chainTripDistanceThreshold: 200,
    chainTripBonus: 10_000,
};

export interface AssignmentCostParams {
    isScheduleAvailable: boolean;
    isDriverAvailable: boolean;
    currentRide: RideRequest | null;
    waitTimeSeconds: number;
    chainDistanceMeters: number | null;
    now?: number;
    config?: DispatchConfig; // Tham số cấu hình tùy chọn
}

export interface ActiveRideInfo {
    status: BuggyStatus;
    pickedUpAt?: number;
    confirmedAt?: number;
}

// --- CÁC HÀM TÍNH TOÁN ĐÃ ĐƯỢC THAM SỐ HÓA ---

export function calculateBusyDriverCost(rideDurationMinutes: number, config: DispatchConfig): number {
    if (rideDurationMinutes >= 5) {
        const cost = config.costBusyNearCompletionBase - (rideDurationMinutes - 5) * 200;
        return Math.max(0, cost);
    } else if (rideDurationMinutes >= 3) {
        return config.costBusyGettingClose;
    } else {
        return config.costBusyJustStarted;
    }
}

export function computeAssignmentCost(params: AssignmentCostParams): number {
    const { 
        isScheduleAvailable, 
        isDriverAvailable, 
        currentRide, 
        waitTimeSeconds, 
        chainDistanceMeters, 
        now = Date.now(),
        config = DEFAULT_DISPATCH_CONFIG // Dùng mặc định nếu không có cấu hình từ resort
    } = params;

    if (!isScheduleAvailable) return config.costUnavailableSchedule;

    let cost = 0;

    if (isDriverAvailable) {
        cost = config.costAvailableDriver;
    } else if (currentRide) {
        const rideDuration = calculateRideDuration({
            status: currentRide.status,
            pickedUpAt: currentRide.pickedUpAt,
            confirmedAt: currentRide.confirmedAt
        }, now);
        
        cost = calculateBusyDriverCost(rideDuration / (1000 * 60), config);

        if (chainDistanceMeters !== null && chainDistanceMeters < config.chainTripDistanceThreshold) {
            cost = chainDistanceMeters - config.chainTripBonus;
        }
    } else {
        cost = config.costOfflineDriver;
    }

    cost -= (waitTimeSeconds * config.waitTimeBonusPerSecond);
    return cost;
}

export function calculateRideDuration(ride: ActiveRideInfo, now: number): number {
    if (ride.status === 'ON_TRIP' && ride.pickedUpAt) return now - ride.pickedUpAt;
    if ((ride.status === 'ARRIVING' || ride.status === 'ASSIGNED') && ride.confirmedAt) return now - ride.confirmedAt;
    return 0;
}

/**
 * Main AI assignment logic function
 */
export async function aiAssignmentLogic(
    pendingRides: RideRequest[],
    availableDrivers: User[],
    allRides: RideRequest[],
    roomTypes?: Array<{ id: string; name: string; isVIP?: boolean }>,
    checkDriverAvailabilityFn?: (driverId: string, date: string, time?: string) => Promise<boolean>,
    config: DispatchConfig = DEFAULT_DISPATCH_CONFIG // Nhận cấu hình từ Database/Admin
): Promise<Array<{ driver: User; ride: RideRequest; cost: number }>> {
    const now = Date.now();
    const assignments: Array<{ driver: User; ride: RideRequest; cost: number }> = [];

    for (const ride of pendingRides) {
        const rideDate = new Date(ride.timestamp).toISOString().split('T')[0];
        const rideTime = new Date(ride.timestamp).toTimeString().substring(0, 8);

        for (const driver of availableDrivers) {
            // Logic lọc VIP... (đã xử lý trong file gốc)

            let isScheduleAvailable = true;
            if (checkDriverAvailabilityFn) {
                isScheduleAvailable = await checkDriverAvailabilityFn(String(driver.id), rideDate, rideTime).catch(() => true);
            }

            const driverActiveRides = allRides.filter(r => String(r.driverId) === String(driver.id) && ['ASSIGNED', 'ARRIVING', 'ON_TRIP'].includes(r.status));
            const isDriverAvailable = driverActiveRides.length === 0;
            const currentRide = driverActiveRides[0] || null;
            const waitTimeSeconds = Math.floor((now - ride.timestamp) / 1000);

            const cost = computeAssignmentCost({
                isScheduleAvailable,
                isDriverAvailable,
                currentRide,
                waitTimeSeconds,
                chainDistanceMeters: null, // Placeholder for GPS logic
                now,
                config
            });

            assignments.push({ driver, ride, cost });
        }
    }

    assignments.sort((a, b) => a.cost - b.cost);

    const assignedRides = new Set<string>();
    const assignedDrivers = new Set<string>();
    const finalAssignments: Array<{ driver: User; ride: RideRequest; cost: number }> = [];

    for (const assignment of assignments) {
        if (!assignedRides.has(assignment.ride.id) && !assignedDrivers.has(String(assignment.driver.id))) {
            if (assignment.cost < config.costUnavailableSchedule) {
                assignedRides.add(assignment.ride.id);
                assignedDrivers.add(String(assignment.driver.id));
                finalAssignments.push(assignment);
            }
        }
    }

    return finalAssignments;
}
