// Shared helpers for merged-ride progress. The driver UI (CurrentJobCardMerged)
// and the guest UI (BuggyRequestModule) both need to reason about the flat
// action list derived from RouteSegment[] and the meaning of `merged_progress`,
// so they share a single source of truth here to avoid drift between the two
// views. See api/_utils/rideUpdateFieldBuilder.ts for why status stays at
// ARRIVING during a merged trip — per-guest progress is derived, not stored.
import type { RideRequest, RouteSegment } from '../types';

export type SegmentAction = {
  type: 'PICKUP' | 'DROPOFF';
  location: string;
  guests: RouteSegment['onBoard'];
  segmentIdx: number;
};

/**
 * Build a flat, semantically-correct action list from route segments.
 * Only emits a PICKUP when new guests actually board (not for guests already
 * on the buggy). Only emits a DROPOFF when guests actually exit at that stop.
 * `mergedProgress = i` means "action i is the next step the driver should
 * take"; once the driver presses the button, progress becomes `i + 1`.
 */
export function buildSegmentActions(segments: RouteSegment[]): SegmentAction[] {
  const result: SegmentAction[] = [];
  let prevOnBoard: RouteSegment['onBoard'] = [];

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const nextSeg = segments[i + 1];

    const boarding = seg.onBoard.filter(
      (g) => !prevOnBoard.some((p) => p.roomNumber === g.roomNumber)
    );
    // Emit one PICKUP per guest so the driver can confirm each individually,
    // even when multiple guests board at the same location.
    for (const guest of boarding) {
      result.push({ type: 'PICKUP', location: seg.from, guests: [guest], segmentIdx: i });
    }

    const exiting = nextSeg
      ? seg.onBoard.filter((g) => !nextSeg.onBoard.some((p) => p.roomNumber === g.roomNumber))
      : [...seg.onBoard];
    if (exiting.length > 0) {
      result.push({ type: 'DROPOFF', location: seg.to, guests: exiting, segmentIdx: i });
    }

    prevOnBoard = seg.onBoard;
  }

  return result;
}

/**
 * For a merged ride: has the guest in `myRoom` already been dropped off?
 * In the new manual flow each ride owns its own status, so we simply check
 * whether the ride's status is COMPLETED.
 *
 * Returns false when the ride isn't merged or no room is given.
 */
export function isMergedGuestDroppedOff(
  ride: Pick<RideRequest, 'isMerged' | 'status' | 'segments' | 'mergedProgress'> | undefined,
  _myRoom: string | undefined
): boolean {
  if (!ride?.isMerged) return false;
  return (ride as any).status === 'COMPLETED';
}

/**
 * Return the location name where `myRoom` is dropped off in a merged trip,
 * or null if the guest isn't part of the merge. Useful for showing a
 * per-guest "arrived at …" subtitle without inheriting the base ride's final
 * destination (which belongs to the last passenger, not necessarily this one).
 */
export function getMergedGuestDropLocation(
  ride: Pick<RideRequest, 'isMerged' | 'segments'> | undefined,
  myRoom: string | undefined
): string | null {
  if (!ride?.isMerged || !ride.segments?.length || !myRoom) return null;
  const actions = buildSegmentActions(ride.segments);
  const drop = actions.find(
    (a) => a.type === 'DROPOFF' && a.guests.some((g) => g.roomNumber === myRoom)
  );
  return drop?.location ?? null;
}
