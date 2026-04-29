// POST handler for ride creation; delegates notification/email side-effects to rideNotificationService
import { Request, Response } from 'express';
import { rideRequestModel } from '../../_models/rideRequestModel.js';
import { ROOM_RIDE_CAP } from '../../_models/rideRequestRoomCapModel.js';
import { notifyOnRideCreated } from '../../_services/rideNotificationService.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import { sseHub } from '../../_services/sseHub.js';

export async function create(req: Request, res: Response) {
  try {
    const ride = await rideRequestModel.create(req.body);
    if (ride.status === 'SEARCHING') {
      notifyOnRideCreated(ride); // fire-and-forget; errors logged inside service
    }
    res.status(201).json(ride);
    sseHub.broadcast('ride-created', { rideId: ride.id });
  } catch (error: any) {
    const msg: string = error?.message || '';
    if (msg.startsWith('ROOM_RIDE_LIMIT_REACHED:')) {
      return res.status(400).json({
        errorCode: 'ROOM_RIDE_LIMIT_REACHED',
        error: msg.slice('ROOM_RIDE_LIMIT_REACHED:'.length),
        limit: ROOM_RIDE_CAP,
      });
    }
    res.status(400).json({ error: getUserFriendlyError(error, 'ride', 'create') });
  }
}
