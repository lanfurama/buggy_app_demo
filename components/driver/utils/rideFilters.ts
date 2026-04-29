import { RideRequest, BuggyStatus } from '../../../types';
import { calculatePriority } from './rideUtils';

export const getPendingRides = (rides: RideRequest[], currentTime: number): RideRequest[] => {
    return rides
        .filter(r => r.status === BuggyStatus.SEARCHING)
        .sort((a, b) => {
            const priorityA = calculatePriority(a, currentTime);
            const priorityB = calculatePriority(b, currentTime);
            // Higher priority first (reverse order since higher number = higher priority)
            return priorityB - priorityA;
        });
};

export const getHistoryRides = (rides: RideRequest[], currentDriverActualId: string | null): RideRequest[] => {
    return rides.filter(r => {
        if (r.status !== BuggyStatus.COMPLETED) return false;
        if (currentDriverActualId) {
            return r.driverId === currentDriverActualId || r.driverId === currentDriverActualId.toString();
        }
        return r.driverId !== undefined && r.driverId !== null;
    }).sort((a, b) => b.timestamp - a.timestamp);
};

/**
 * Satellite rides (merged into another) share one logical trip with the base row.
 * Omit them from driver history so we don't show duplicate "single guest" cards next to the merged card.
 */
export const excludeMergedSatelliteHistoryRows = (rides: RideRequest[]): RideRequest[] =>
    rides.filter(r => !r.mergedIntoId);

/** Completed base + satellites for per-guest times on merged history cards. */
export const getMergeGroupMembersForHistory = (allRides: RideRequest[], base: RideRequest): RideRequest[] => {
    if (!base.isMerged) return [];
    return allRides
        .filter(
            r =>
                r.status === BuggyStatus.COMPLETED &&
                (r.id === base.id || r.mergedIntoId === base.id),
        )
        .sort((a, b) => a.timestamp - b.timestamp);
};

/** Walk-in rides use synthetic room ids `WI-…` from the API. */
export const isWalkInRoomNumber = (roomNumber: string | undefined): boolean =>
    /^WI-/i.test((roomNumber ?? '').trim());

export type DriverHistoryFilter = 'all' | 'walkin' | 'room' | 'merged';

export const filterDriverHistoryRides = (rides: RideRequest[], filter: DriverHistoryFilter): RideRequest[] => {
    switch (filter) {
        /** Walk-in only — not merged (merged trips use tab “Gộp chuyến”). */
        case 'walkin':
            return rides.filter(r => isWalkInRoomNumber(r.roomNumber) && !r.isMerged);
        /** Single guest / phòng — excludes merged rows (those only appear under Merged or All). */
        case 'room':
            return rides.filter(r => !isWalkInRoomNumber(r.roomNumber) && !r.isMerged);
        case 'merged':
            return rides.filter(r => Boolean(r.isMerged));
        default:
            return rides;
    }
};

const HISTORY_SEARCH_FIELDS = (r: RideRequest): string =>
    [r.roomNumber, r.guestName, r.pickup, r.destination, r.vehicleNumber, r.notes].filter(Boolean).join(' ');

function historySearchHaystack(ride: RideRequest, allRides: RideRequest[] | undefined): string {
    let hay = HISTORY_SEARCH_FIELDS(ride);
    if (allRides && ride.isMerged) {
        for (const s of allRides) {
            if (s.mergedIntoId === ride.id) {
                hay += ` ${HISTORY_SEARCH_FIELDS(s)}`;
            }
        }
    }
    return hay;
}

/**
 * Case-insensitive substring match on room, guest, pickup, destination, vehicle, notes.
 * Pass `allRides` so merged base rows also match text from satellite rides (hidden from the list).
 */
export const filterDriverHistoryBySearch = (
    rides: RideRequest[],
    query: string,
    allRides?: RideRequest[],
): RideRequest[] => {
    const q = query.trim().toLowerCase();
    if (!q) return rides;
    return rides.filter(r => historySearchHaystack(r, allRides).toLowerCase().includes(q));
};

export const getCurrentRide = (rides: RideRequest[], myRideId: string | null): RideRequest | undefined => {
    return rides.find(r => r.id === myRideId);
};
