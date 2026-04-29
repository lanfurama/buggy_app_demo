import { RideRequest } from '../../../types';

export { DESTINATION_PLACEHOLDER, displayDestination } from '../../../utils/destinationDisplay';
export { formatFullDateTime } from '../../../utils/buggyTimeUtils';

/**
 * Format timestamp to time string (HH:MM)
 */
export const formatTime = (ts?: number): string => {
    return ts ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-';
};

/**
 * Calculate waiting time in minutes
 */
export const getWaitingTime = (timestamp: number, currentTime: number): number => {
    const waitingMs = Math.max(0, currentTime - timestamp);
    return Math.floor(waitingMs / (1000 * 60)); // minutes
};

/**
 * Format waiting time for display
 */
export const formatWaitingTime = (timestamp: number, currentTime: number): string => {
    const elapsedMs = Math.max(0, currentTime - timestamp);
    const seconds = Math.floor(elapsedMs / 1000);

    if (seconds < 60) return `${seconds}s`;

    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h`;

    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d`;

    const months = Math.floor(days / 30);
    if (months < 12) return `${months}mo`;

    const years = Math.floor(months / 12);
    return `${years}y`;
};

/**
 * Get waiting time color based on duration
 */
export const getWaitingTimeColor = (timestamp: number, currentTime: number): string => {
    const minutes = getWaitingTime(timestamp, currentTime);
    if (minutes >= 10) {
        return 'text-red-600 font-bold'; // > 10 minutes - red
    } else if (minutes >= 5) {
        return 'text-orange-600 font-semibold'; // 5-10 minutes - orange
    } else {
        return 'text-gray-600'; // < 5 minutes - gray
    }
};

/** Translation key for priority badge (use with t() in component). */
export type PriorityLabelKey = 'driver_priority_urgent' | 'driver_priority_high' | 'driver_priority_new';

/**
 * Get priority badge info for a ride based on waiting time only.
 */
export const getPriorityInfo = (ride: RideRequest, currentTime: number): { labelKey: PriorityLabelKey; color: string; textColor: string; border?: string } => {
    const waitingMinutes = getWaitingTime(ride.timestamp, currentTime);

    if (waitingMinutes > 10) {
        return { labelKey: 'driver_priority_urgent', color: 'bg-red-500', textColor: 'text-white' };
    } else if (waitingMinutes > 5) {
        return { labelKey: 'driver_priority_high', color: 'bg-orange-500', textColor: 'text-white' };
    } else {
        return { labelKey: 'driver_priority_new', color: 'bg-emerald-500', textColor: 'text-white' };
    }
};

/**
 * Calculate priority for sorting ride requests.
 * Pure wait-time ordering: whoever requested first appears first.
 */
export const calculatePriority = (ride: RideRequest, _currentTime: number): number => {
    // Older timestamp → smaller number → has been waiting longer.
    // Negate so that older requests get a higher priority value.
    return -ride.timestamp;
};
