import { Router } from 'express';
import { ridesOverTime, avgWaitTime, driverPerformance, fleetStatus } from '../_controllers/reportController.js';

const router = Router();

// GET /api/v1/reports/rides-over-time?range=today|7days|month|custom&from=DATE&to=DATE
router.get('/rides-over-time', ridesOverTime);

// GET /api/v1/reports/avg-wait-time?range=today|7days|month|custom&from=DATE&to=DATE
router.get('/avg-wait-time', avgWaitTime);

// GET /api/v1/reports/driver-performance?range=today|7days|month|custom&from=DATE&to=DATE
router.get('/driver-performance', driverPerformance);

// GET /api/v1/reports/fleet-status (always current snapshot, no range filter)
router.get('/fleet-status', fleetStatus);

export default router;
