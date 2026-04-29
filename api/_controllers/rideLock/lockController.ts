// POST /api/rides/lock and DELETE /api/rides/lock/:rideId — acquire and release ride assignment locks
import { Request, Response } from 'express';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import logger from '../../_utils/logger.js';
import pool from '../../_config/database.js';

export async function acquireLock(req: Request, res: Response) {
  try {
    const { rideId, driverId } = req.body;
    if (!rideId || !driverId) {
      return res.status(400).json({ success: false, message: 'Missing required fields: rideId, driverId' });
    }
    const result = await pool.query(
      `SELECT try_lock_ride_assignment($1, $2, $3) as result`,
      [parseInt(rideId), driverId, 30]
    );
    const lockResult = result.rows[0].result;
    if (lockResult.success) {
      logger.info({ rideId, driverId, expiresAt: lockResult.expires_at }, '[RideLock] Lock acquired');
      res.json(lockResult);
    } else {
      logger.warn({ rideId, driverId, reason: lockResult.message }, '[RideLock] Lock failed');
      res.status(409).json(lockResult);
    }
  } catch (error: any) {
    logger.error({ err: error, rideId: req.body.rideId }, '[RideLock] Error acquiring lock');
    res.status(500).json({ success: false, message: getUserFriendlyError(error, 'ride', 'lock') });
  }
}

export async function releaseLock(req: Request, res: Response) {
  try {
    const { rideId } = req.params;
    const { driverId } = req.body;
    if (!driverId) {
      return res.status(400).json({ success: false, message: 'Missing required field: driverId' });
    }
    const result = await pool.query(
      `UPDATE ride_requests
       SET assignment_locked_at = NULL, assignment_locked_by = NULL, lock_expires_at = NULL
       WHERE id = $1 AND assignment_locked_by = $2 AND status = 'SEARCHING'
       RETURNING id`,
      [parseInt(rideId), driverId]
    );
    if (result.rows.length > 0) {
      logger.info({ rideId, driverId }, '[RideLock] Lock released');
      res.json({ success: true, message: 'Lock released successfully' });
    } else {
      res.status(404).json({ success: false, message: 'No lock found or lock not owned by this driver' });
    }
  } catch (error: any) {
    logger.error({ err: error, rideId: req.params.rideId }, '[RideLock] Error releasing lock');
    res.status(500).json({ success: false, message: getUserFriendlyError(error, 'ride', 'unlock') });
  }
}
