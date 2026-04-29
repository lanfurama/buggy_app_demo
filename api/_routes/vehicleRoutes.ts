/**
 * Vehicle Routes
 * API endpoints for vehicle management
 */

import { Router } from 'express';
import {
    getVehicles,
    createVehicle,
    updateVehicle,
    deleteVehicle,
    getVehicleStats,
    getAvailableVehicles,
    getAverageVehicleCapacity
} from '../vehicles.js';

const router = Router();

// GET /api/v1/vehicles - Get all vehicles with filtering
router.get('/', getVehicles);

// GET /api/v1/vehicles/stats - Get vehicle statistics
router.get('/stats', getVehicleStats);

// GET /api/v1/vehicles/available - Get available vehicles
router.get('/available', getAvailableVehicles);

// GET /api/v1/vehicles/average-capacity - Get average capacity of available vehicles
router.get('/average-capacity', getAverageVehicleCapacity);

// POST /api/v1/vehicles - Create new vehicle
router.post('/', createVehicle);

// PUT /api/v1/vehicles/:id - Update vehicle
router.put('/:id', updateVehicle);

// DELETE /api/v1/vehicles/:id - Delete vehicle
router.delete('/:id', deleteVehicle);

export default router;