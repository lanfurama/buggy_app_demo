// GET handlers for ride requests: list, single, by room, by status
import { Request, Response } from 'express';
import { rideRequestModel } from '../../_models/rideRequestModel.js';
import { ROOM_RIDE_CAP } from '../../_models/rideRequestRoomCapModel.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';

export async function getAll(req: Request, res: Response) {
  try {
    res.json(await rideRequestModel.getAll());
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function getById(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: 'Invalid ride request ID' });
    const ride = await rideRequestModel.getById(id);
    if (!ride) return res.status(404).json({ error: 'Ride request not found' });
    res.json(ride);
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function getByRoomNumber(req: Request, res: Response) {
  try {
    res.json(await rideRequestModel.getByRoomNumber(req.params.roomNumber));
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function getActiveByRoomNumber(req: Request, res: Response) {
  try {
    const ride = await rideRequestModel.getActiveByRoomNumber(req.params.roomNumber);
    if (!ride) return res.status(404).json({ error: 'No active ride found' });
    res.json(ride);
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function getByStatus(req: Request, res: Response) {
  try {
    const validStatuses = ['IDLE', 'SEARCHING', 'ASSIGNED', 'ARRIVING', 'ON_TRIP', 'COMPLETED', 'CANCELLED'];
    if (!validStatuses.includes(req.params.status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }
    res.json(await rideRequestModel.getByStatus(req.params.status as any));
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function getRoomActiveCount(req: Request, res: Response) {
  try {
    const { roomNumber } = req.params;
    const activeCount = await rideRequestModel.getActiveRideCountForRoom(roomNumber);
    res.json({ roomNumber, activeCount, limit: ROOM_RIDE_CAP, remaining: Math.max(0, ROOM_RIDE_CAP - activeCount) });
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function getRoomActiveRides(req: Request, res: Response) {
  try {
    res.json(await rideRequestModel.getActiveRidesForRoom(req.params.roomNumber));
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}

export async function getSharedRidesInfo(req: Request, res: Response) {
  try {
    const driverId = parseInt(req.params.driverId);
    const excludeRideId = parseInt(req.query.excludeRideId as string) || 0;
    if (isNaN(driverId)) return res.status(400).json({ error: 'Invalid driverId' });
    const info = await rideRequestModel.getSharedRidesInfo(driverId, excludeRideId);
    res.json(info ?? { totalGuests: 0, sharedCount: 0 });
  } catch (error: any) {
    res.status(500).json({ error: getUserFriendlyError(error, 'ride') });
  }
}
