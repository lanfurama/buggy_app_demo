import { Router } from 'express';
import { rideRequestController } from '../_controllers/rideRequestController.js';
import { requireStaff, requireRole } from '../_middleware/authorize.js';

const router = Router();

router.get('/', requireStaff, rideRequestController.getAll);
router.get('/reports/historical', requireStaff, rideRequestController.getHistoricalReports);
router.get('/reports/statistics', requireStaff, rideRequestController.getReportStatistics);
router.get('/reports/driver-performance', requireStaff, rideRequestController.getDriverPerformanceStats);
router.get('/room/:roomNumber', rideRequestController.getByRoomNumber);
router.get('/room/:roomNumber/active', rideRequestController.getActiveByRoomNumber);
router.get('/room/:roomNumber/active-count', rideRequestController.getRoomActiveCount);
router.get('/room/:roomNumber/active-rides', rideRequestController.getRoomActiveRides);
router.get('/driver/:driverId/shared', requireStaff, rideRequestController.getSharedRidesInfo);
router.get('/status/:status', requireStaff, rideRequestController.getByStatus);
router.get('/:id', rideRequestController.getById);
router.post('/', rideRequestController.create);
router.put('/:id', requireStaff, rideRequestController.update);
router.delete('/room/:roomNumber/all-active', requireRole(['ADMIN', 'SUPERVISOR', 'RECEPTION']), rideRequestController.deleteAllActiveByRoom);
router.delete('/:id', rideRequestController.delete);

export default router;

