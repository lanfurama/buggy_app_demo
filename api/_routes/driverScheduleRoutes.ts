import { Router } from 'express';
import { driverScheduleController } from '../_controllers/driverScheduleController.js';
import { requireStaff, requireRole } from '../_middleware/authorize.js';

const router = Router();

// Block GUEST from all schedule endpoints
router.use(requireStaff);

// Get all schedules for a driver
router.get('/driver/:driverId', driverScheduleController.getByDriverId);

// Get schedule for a specific date
router.get('/driver/:driverId/date', driverScheduleController.getByDate);

// Get schedules for a date range
router.get('/driver/:driverId/range', driverScheduleController.getByDateRange);

// Get all schedules for a date range (all drivers)
router.get('/range', driverScheduleController.getAllByDateRange);

// Check if driver is available
router.get('/driver/:driverId/availability', driverScheduleController.checkAvailability);

// Write operations on schedule — admin/supervisor/reception only (not driver self)
const canManageSchedule = requireRole(['ADMIN', 'SUPERVISOR', 'RECEPTION']);

// Create or update a schedule
router.post('/driver/:driverId', canManageSchedule, driverScheduleController.upsert);
router.put('/driver/:driverId', canManageSchedule, driverScheduleController.upsert);

// Delete a schedule
router.delete('/driver/:driverId', canManageSchedule, driverScheduleController.delete);

export default router;

