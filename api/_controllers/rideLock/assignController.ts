// POST /api/rides/assign — completes the assignment of a pre-locked ride
import { Request, Response } from 'express';
import { rideRequestModel } from '../../_models/rideRequestModel.js';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import logger from '../../_utils/logger.js';
import pool from '../../_config/database.js';
import { sseHub } from '../../_services/sseHub.js';

export async function assignRide(req: Request, res: Response) {
  try {
    const { rideId, driverId, eta } = req.body;
    if (!rideId || !driverId) {
      return res.status(400).json({ success: false, message: 'Missing required fields: rideId, driverId' });
    }

    const result = await pool.query(
      `SELECT assign_locked_ride($1, $2, $3) as result`,
      [parseInt(rideId), driverId, eta || 5]
    );
    const assignResult = result.rows[0].result;

    if (assignResult.success) {
      logger.info({ rideId, driverId, eta }, '[RideLock] Ride assigned successfully');
      const updatedRide = await rideRequestModel.getById(parseInt(rideId));
      res.json({ success: true, message: 'Ride assigned successfully', ride: updatedRide });
      sseHub.broadcast('ride-updated', { rideId: parseInt(rideId), driverId: parseInt(driverId) });
    } else {
      logger.warn({ rideId, driverId, reason: assignResult.message }, '[RideLock] Failed to assign ride');
      res.status(400).json(assignResult);
    }
  } catch (error: any) {
    logger.error({ err: error, rideId: req.body.rideId }, '[RideLock] Error assigning ride');
    res.status(500).json({ success: false, message: getUserFriendlyError(error, 'ride', 'assign') });
  }
}
