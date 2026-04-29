// Admin/debug endpoints: list active locks and manually cleanup expired locks
import { Request, Response } from 'express';
import { getUserFriendlyError } from '../../_utils/errorUtils.js';
import logger from '../../_utils/logger.js';
import pool from '../../_config/database.js';

export async function getLocks(req: Request, res: Response) {
  try {
    const result = await pool.query(`
      SELECT
        rr.id as ride_id, rr.guest_name, rr.pickup, rr.destination,
        rr.assignment_locked_by as driver_id,
        rr.assignment_locked_at, rr.lock_expires_at,
        CASE WHEN rr.lock_expires_at < NOW() THEN 'EXPIRED' ELSE 'ACTIVE' END as lock_status
      FROM ride_requests rr
      WHERE rr.assignment_locked_at IS NOT NULL
      ORDER BY rr.assignment_locked_at DESC
    `);
    res.json({ success: true, locks: result.rows, count: result.rows.length });
  } catch (error: any) {
    logger.error({ err: error }, '[RideLock] Error fetching locks');
    res.status(500).json({ success: false, message: getUserFriendlyError(error, 'ride') });
  }
}

export async function cleanupLocks(req: Request, res: Response) {
  try {
    const result = await pool.query(`SELECT cleanup_expired_ride_locks() as cleaned_count`);
    const cleanedCount = result.rows[0].cleaned_count;
    logger.info({ cleanedCount }, '[RideLock] Manual lock cleanup completed');
    res.json({ success: true, message: `Cleaned up ${cleanedCount} expired locks`, cleaned_count: cleanedCount });
  } catch (error: any) {
    logger.error({ err: error }, '[RideLock] Error during manual cleanup');
    res.status(500).json({ success: false, message: getUserFriendlyError(error, 'ride') });
  }
}
