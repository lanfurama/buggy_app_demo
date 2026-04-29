/**
 * POST /api/v1/rides/merge-accept
 *
 * Atomically merges two SEARCHING ride requests and assigns them to the calling
 * driver. Replaces the two-call pattern in useDriverMerge that could leave the
 * second ride stranded if the second UPDATE failed, and prevents two drivers
 * from racing to accept the same pair.
 *
 * Body:
 *   {
 *     baseRideId: number,
 *     otherRideId: number,
 *     driverId: number,
 *     merged: {
 *       roomNumber, guestName, guestCount, notes, pickup, destination,
 *       timestamp, segments, eta
 *     }
 *   }
 */

import { Request, Response } from 'express';
import { mergeAcceptAtomic } from '../../_models/rideRequestMergeModel.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import logger from '../../_utils/logger.js';
import { sseHub } from '../../_services/sseHub.js';

function toInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === 'string' && value.trim() !== '') {
    const n = parseInt(value, 10);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export async function mergeAccept(req: Request, res: Response) {
  try {
    const { baseRideId, otherRideId, driverId, merged } = req.body ?? {};

    const baseId = toInt(baseRideId);
    const otherId = toInt(otherRideId);
    const dId = toInt(driverId);

    if (baseId == null || otherId == null || dId == null) {
      return res.status(400).json({
        success: false,
        message: 'Missing or invalid required fields: baseRideId, otherRideId, driverId',
      });
    }

    if (!merged || typeof merged !== 'object') {
      return res.status(400).json({ success: false, message: 'Missing merged payload' });
    }

    const required: Array<keyof typeof merged> = [
      'roomNumber',
      'guestName',
      'guestCount',
      'pickup',
      'destination',
      'timestamp',
      'segments',
      'eta',
    ];
    for (const key of required) {
      if (merged[key] === undefined) {
        return res
          .status(400)
          .json({ success: false, message: `Missing merged.${String(key)}` });
      }
    }

    // Authorization: a DRIVER can only merge rides onto themselves. Elevated
    // staff (reception/admin/supervisor) may merge on behalf of any driver.
    const caller = req.user;
    if (caller?.role === 'DRIVER' && caller.id !== dId) {
      logger.warn(
        { callerId: caller.id, claimedDriverId: dId },
        '[MergeAccept] Driver attempted to merge as another driver'
      );
      return res.status(403).json({
        success: false,
        message: 'Drivers can only merge rides onto themselves',
      });
    }

    const outcome = await mergeAcceptAtomic({
      baseRideId: baseId,
      otherRideId: otherId,
      driverId: dId,
      merged: {
        roomNumber: String(merged.roomNumber),
        guestName: String(merged.guestName),
        guestCount: toInt(merged.guestCount) ?? 1,
        notes: merged.notes ? String(merged.notes) : null,
        pickup: String(merged.pickup),
        destination: String(merged.destination),
        timestamp: toInt(merged.timestamp) ?? Date.now(),
        segments: merged.segments,
        eta: toInt(merged.eta) ?? 5,
      },
    });

    if (outcome.success === true) {
      logger.info(
        { baseRideId: baseId, otherRideId: otherId, driverId: dId },
        '[MergeAccept] Rides merged atomically'
      );
      res.json(outcome);
      sseHub.broadcast('ride-updated', { rideId: baseId, otherRideId: otherId, action: 'merge' });
      return;
    }

    // Conflict (lost the race, or state changed) → 409 so client can refresh
    const status =
      outcome.code === 'NOT_FOUND' ? 404 : outcome.code === 'DB_ERROR' ? 500 : 409;
    logger.warn(
      {
        baseRideId: baseId,
        otherRideId: otherId,
        driverId: dId,
        code: outcome.code,
        message: outcome.message,
      },
      '[MergeAccept] Failed'
    );
    return res.status(status).json(outcome);
  } catch (error: any) {
    logger.error({ err: error }, '[MergeAccept] Internal error');
    return res.status(500).json({
      success: false,
      message: getUserFriendlyError(error, 'ride', 'merge'),
    });
  }
}
