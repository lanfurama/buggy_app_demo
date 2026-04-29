// Ride lock routes: atomic assignment, locking, and admin/debug endpoints
import { Router } from 'express';
import { acceptRide } from '../_controllers/rideLock/acceptController.js';
import { acquireLock, releaseLock } from '../_controllers/rideLock/lockController.js';
import { assignRide } from '../_controllers/rideLock/assignController.js';
import { getLocks, cleanupLocks } from '../_controllers/rideLock/adminController.js';
import { mergeAccept } from '../_controllers/rideLock/mergeController.js';
import { requireRole, requireStaff } from '../_middleware/authorize.js';

const router = Router();

const adminOnly = requireRole(['ADMIN', 'SUPERVISOR']);

router.post('/accept', requireStaff, acceptRide);
router.post('/merge-accept', requireStaff, mergeAccept);
router.post('/lock', requireStaff, acquireLock);
router.post('/assign', requireStaff, assignRide);
router.delete('/lock/:rideId', requireStaff, releaseLock);

// Debug / admin-only — these expose or wipe lock state
router.get('/locks', adminOnly, getLocks);
router.post('/cleanup-locks', adminOnly, cleanupLocks);

export default router;
