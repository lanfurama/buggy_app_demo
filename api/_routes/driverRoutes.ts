/**
 * Driver Routes
 * API endpoints for driver-vehicle assignments and driver operations
 */

import { Router } from 'express';
import {
    getDriverVehicleAssignment,
    assignVehicleToDriver,
    unassignVehicleFromDriver,
    getAllDriverVehicleAssignments,
    getOnlineDriversWithVehicles,
    updateDriverVehicleStatus,
    getDriverStats
} from '../drivers.js';
import { requireStaff } from '../_middleware/authorize.js';

const router = Router();

// Block GUEST from all driver endpoints; individual write ops additionally gate below.
router.use(requireStaff);

// GET /api/v1/drivers/stats - Get driver statistics
router.get('/stats', getDriverStats);

// GET /api/v1/drivers/vehicle-assignments - Get all driver-vehicle assignments
router.get('/vehicle-assignments', getAllDriverVehicleAssignments);

// GET /api/v1/drivers/online-with-vehicles - Get online drivers with vehicles
router.get('/online-with-vehicles', getOnlineDriversWithVehicles);

// POST /api/v1/drivers/assign-vehicle - Assign vehicle to driver
// Admin/Supervisor/Reception can assign any driver; Driver can only self-assign
router.post('/assign-vehicle', (req, res, next) => {
    const caller = req.user;
    if (!caller) return res.status(401).json({ error: 'Unauthenticated' });
    const isElevated = ['ADMIN', 'SUPERVISOR', 'RECEPTION'].includes(caller.role);
    if (!isElevated) {
        // Tự phân công: bất kỳ role staff nào (DRIVER, STAFF, …) chỉ được gán xe cho chính user.id của họ
        const requestedDriverId = String(req.body?.driver_id ?? '');
        if (requestedDriverId !== String(caller.id)) {
            return res.status(403).json({ error: 'You can only assign a vehicle to yourself' });
        }
    }
    next();
}, assignVehicleToDriver);

// POST /api/v1/drivers/unassign-vehicle — staff có thể gỡ xe cho bất kỳ tài xế; DRIVER chỉ được tự gỡ xe của mình
router.post('/unassign-vehicle', (req, res, next) => {
    const caller = req.user;
    if (!caller) return res.status(401).json({ error: 'Unauthenticated' });
    const isElevated = ['ADMIN', 'SUPERVISOR', 'RECEPTION'].includes(caller.role);
    if (!isElevated) {
        const requestedDriverId = String(req.body?.driver_id ?? '');
        if (requestedDriverId !== String(caller.id)) {
            return res.status(403).json({ error: 'You can only unassign your own vehicle' });
        }
    }
    next();
}, unassignVehicleFromDriver);

// GET /api/v1/drivers/:id/vehicle-assignment - Get driver's vehicle assignment
router.get('/:id/vehicle-assignment', getDriverVehicleAssignment);

// PUT /api/v1/drivers/:id/vehicle-status - Update driver's vehicle status (driver self or admin/supervisor)
router.put('/:id/vehicle-status', (req, res, next) => {
    const targetId = parseInt(req.params.id, 10);
    const caller = req.user;
    if (!caller) {
        return res.status(401).json({ error: 'Unauthenticated' });
    }
    const isElevated = ['ADMIN', 'SUPERVISOR', 'RECEPTION'].includes(caller.role);
    if (!isElevated && caller.id !== targetId) {
        return res.status(403).json({ error: 'Drivers can only update their own vehicle status' });
    }
    next();
}, updateDriverVehicleStatus);

export default router;