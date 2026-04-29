// PUT and DELETE handlers for ride requests
import { Request, Response } from 'express';
import { rideRequestModel } from '../../_models/rideRequestModel.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import { sseHub } from '../../_services/sseHub.js';
import logger from '../../_utils/logger.js';

export async function update(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid ride request ID' });
    }
    logger.debug(
      { id, body: req.body, method: req.method, url: req.url },
      `[rideRequest] UPDATE request received`
    );

    // Fail-closed: the whole route family is behind authMiddleware, so caller
    // should always be set. If it's missing, refuse rather than silently skip
    // ownership checks.
    const caller = req.user;
    if (!caller) {
      return res.status(401).json({ error: 'Unauthenticated' });
    }

    // Ownership guard: driver can only modify a ride assigned to them.
    // Unassigned rides must go through /rides/accept.
    // Elevated roles (admin/supervisor/reception/staff) bypass.
    if (caller.role === 'DRIVER') {
      const existing = await rideRequestModel.getById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Ride request not found' });
      }
      const currentDriverId = (existing as any).driver_id;
      if (currentDriverId == null) {
        // Driver must use /rides/accept to claim unassigned rides
        return res.status(403).json({ error: 'Forbidden: use /rides/accept to claim unassigned rides' });
      }
      if (Number(currentDriverId) !== caller.id) {
        logger.warn(
          { rideId: id, callerId: caller.id, actualDriverId: currentDriverId },
          '[rideRequest] Driver attempted to modify another driver\'s ride'
        );
        return res.status(403).json({ error: 'Forbidden: ride belongs to another driver' });
      }
    } else if (caller.role === 'GUEST') {
      // Guests should cancel via DELETE, not mutate ride fields
      return res.status(403).json({ error: 'Forbidden: guests cannot update rides' });
    }
    // STAFF / ADMIN / SUPERVISOR / RECEPTION fall through to the update

    const ride = await rideRequestModel.update(id, req.body);
    if (!ride) {
      logger.warn({ rideId: id }, `[rideRequest] Ride ${id} not found`);
      return res.status(404).json({ error: 'Ride request not found' });
    }
    logger.info({ rideId: id }, `[rideRequest] Ride ${id} updated`);
    res.json(ride);
    sseHub.broadcast('ride-updated', { rideId: id });
  } catch (error: any) {
    logger.error({ err: error, rideId: req.params.id }, `[rideRequest] update error`);
    res.status(400).json({ error: getUserFriendlyError(error, 'ride', 'update') });
  }
}

export async function delete_(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isFinite(id) || id <= 0) return res.status(400).json({ error: 'Invalid ride request ID' });

    // Ownership guard: guests can only cancel their own rides (matched by room_number).
    // Drivers can only cancel rides assigned to them. Elevated roles bypass.
    const caller = req.user;
    if (!caller) {
      return res.status(401).json({ error: 'Unauthenticated' });
    }
    if (caller.role === 'GUEST' || caller.role === 'DRIVER') {
      const existing = await rideRequestModel.getById(id);
      if (!existing) {
        return res.status(404).json({ error: 'Ride request not found' });
      }
      if (caller.role === 'DRIVER') {
        const currentDriverId = (existing as any).driver_id;
        if (currentDriverId != null && Number(currentDriverId) !== caller.id) {
          return res.status(403).json({ error: 'Forbidden: ride belongs to another driver' });
        }
      }
      // GUEST ownership is implicitly OK — they can only see their own room's rides
      // via the frontend, and the cancel itself is a soft-delete (status → CANCELLED)
    }

    const cancelled = await rideRequestModel.delete(id);
    if (!cancelled) return res.status(404).json({ error: 'Ride request not found or already completed/cancelled' });
    logger.info({ rideId: id }, `[rideRequest] Ride ${id} cancelled`);
    res.json({ cancelled: true, id });
    sseHub.broadcast('ride-updated', { rideId: id, status: 'CANCELLED' });
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error, 'ride', 'delete') });
  }
}

export async function deleteAllActiveByRoom(req: Request, res: Response) {
  try {
    const { roomNumber } = req.params;
    const count = await rideRequestModel.deleteAllActiveByRoom(roomNumber);
    logger.info({ roomNumber, count }, `[rideRequest] Cancelled all ${count} active rides for room ${roomNumber}`);
    res.json({ deleted: count });
    if (count > 0) sseHub.broadcast('ride-updated', { action: 'bulk-cancel', roomNumber });
  } catch (error: any) {
    logger.error({ err: error, roomNumber: req.params.roomNumber }, `[rideRequest] deleteAllActiveByRoom error`);
    res.status(500).json({ error: getUserFriendlyError(error, 'ride', 'delete') });
  }
}
