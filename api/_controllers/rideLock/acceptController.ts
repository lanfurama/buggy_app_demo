// POST /api/rides/accept — atomically assigns a ride to a driver via SQL function
import { Request, Response } from 'express';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import logger from '../../_utils/logger.js';
import pool from '../../_config/database.js';
import { sseHub } from '../../_services/sseHub.js';

export async function acceptRide(req: Request, res: Response) {
  try {
    const { rideId, driverId, eta } = req.body;
    if (!rideId || !driverId) {
      return res.status(400).json({ success: false, message: 'Missing required fields: rideId, driverId' });
    }
    const dId = parseInt(driverId);
    const rId = parseInt(rideId);
    if (isNaN(dId) || isNaN(rId)) {
      return res.status(400).json({ success: false, message: 'Invalid rideId or driverId format (must be numeric)' });
    }

    const result = await pool.query(`SELECT accept_ride_atomic($1, $2, $3) as result`, [rId, dId, eta || 5]);
    const acceptResult = result.rows[0].result;

    if (acceptResult.success) {
      logger.info({ rideId: rId, driverId: dId }, '[RideAccept] Ride accepted atomically');
      res.json(acceptResult);
      sseHub.broadcast('ride-updated', { rideId: rId, driverId: dId, status: 'ASSIGNED' });
    } else {
      logger.warn({ rideId: rId, driverId: dId, reason: acceptResult.message }, '[RideAccept] Failed to accept ride');
      res.status(409).json(acceptResult);
    }
  } catch (error: any) {
    logger.error({ err: error, rideId: req.body.rideId }, '[RideAccept] Internal error');
    res.status(500).json({ success: false, message: getUserFriendlyError(error, 'ride', 'accept') });
  }
}
