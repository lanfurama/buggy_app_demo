import { RideRequest } from '../../../types';

/**
 * Base ride stores combined room / guest strings after merge. Strip satellite parts
 * so the base guest shows only their own room + name (same logic as CurrentJobCardMerged).
 */
export function extractBaseRideDisplay(
    baseRide: RideRequest,
    satellites: RideRequest[],
): { roomNumber: string; guestName: string; guestCount: number } {
    if (satellites.length === 0) {
        return {
            roomNumber: baseRide.roomNumber,
            guestName: baseRide.guestName || '',
            guestCount: baseRide.guestCount ?? 1,
        };
    }
    const satelliteRooms = new Set(satellites.map(s => s.roomNumber));
    const roomParts = baseRide.roomNumber.split('+').filter(p => !satelliteRooms.has(p.trim()));
    const roomNumber = roomParts.join('+') || baseRide.roomNumber;

    let guestName = baseRide.guestName || '';
    for (const s of satellites) {
        if (s.guestName) {
            guestName = guestName.replace(` + ${s.guestName}`, '').replace(`${s.guestName} + `, '').trim();
        }
    }

    const satelliteTotal = satellites.reduce((sum, s) => sum + (s.guestCount ?? 1), 0);
    const guestCount = Math.max(1, (baseRide.guestCount ?? 1) - satelliteTotal);

    return { roomNumber, guestName, guestCount };
}

export function getMergeMemberDisplay(
    member: RideRequest,
    baseRide: RideRequest,
    satellites: RideRequest[],
): { roomNumber: string; guestName: string } {
    if (member.id === baseRide.id) {
        const x = extractBaseRideDisplay(baseRide, satellites);
        return { roomNumber: x.roomNumber, guestName: x.guestName };
    }
    return { roomNumber: member.roomNumber, guestName: member.guestName || '' };
}
