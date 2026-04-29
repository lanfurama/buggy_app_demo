/**
 * Driver Management API Endpoints
 * Handles driver-vehicle assignments and driver-specific operations
 */

import { connectDB } from '../config/database.js';
import { getUserFriendlyError } from './_utils/errorUtils.js';

/**
 * GET /api/drivers/:id/vehicle-assignment
 * Get current vehicle assignment for a driver
 */
export async function getDriverVehicleAssignment(req, res) {
    try {
        const db = await connectDB();
        const { id: driverId } = req.params;

        // Get active assignment with joined vehicle + driver info
        const result = await db.query(`
            SELECT
                dva.driver_id::text AS driver_id,
                COALESCE(NULLIF(TRIM(u.last_name), ''), 'Driver ' || dva.driver_id::text) AS driver_name,
                dva.vehicle_id::text AS vehicle_id,
                v.vehicle_number,
                v.model,
                v.vehicle_type,
                v.color,
                v.capacity,
                v.status AS vehicle_status,
                CASE
                    WHEN v.status = 'IN_USE' THEN 'In Use'
                    WHEN v.status = 'AVAILABLE' THEN 'Ready'
                    WHEN v.status = 'MAINTENANCE' THEN 'Maintenance'
                    WHEN v.status = 'OUT_OF_SERVICE' THEN 'Out of Service'
                    ELSE 'Unknown'
                END AS status_display,
                dva.assigned_at
            FROM driver_vehicle_assignments dva
            LEFT JOIN users u ON u.id = dva.driver_id
            LEFT JOIN vehicles v ON v.id = dva.vehicle_id
            WHERE dva.driver_id = $1
              AND dva.is_active = TRUE
              AND dva.released_at IS NULL
            ORDER BY dva.assigned_at DESC
            LIMIT 1
        `, [driverId]);

        if (result.rows.length === 0) {
            return res.json({
                success: true,
                assignment: null,
                message: 'No vehicle assigned to this driver'
            });
        }

        res.json({
            success: true,
            assignment: result.rows[0]
        });
    } catch (error) {
        console.error('Error fetching driver vehicle assignment:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch vehicle assignment',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * POST /api/drivers/assign-vehicle
 * Assign a vehicle to a driver
 */
export async function assignVehicleToDriver(req, res) {
    const db = await connectDB();
    const client = await db.connect();
    try {
        const { driver_id, vehicle_id } = req.body;

        if (!driver_id || !vehicle_id) {
            client.release();
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: driver_id, vehicle_id'
            });
        }

        await client.query('BEGIN');

        // Lock vehicle row to prevent concurrent assignment race condition
        const vehicleCheck = await client.query(
            `SELECT id, vehicle_number, model, vehicle_type, color, capacity, status
             FROM vehicles WHERE id = $1 FOR UPDATE`,
            [vehicle_id]
        );
        if (vehicleCheck.rows.length === 0) {
            await client.query('ROLLBACK');
            client.release();
            return res.status(400).json({ success: false, message: 'Vehicle not found' });
        }
        const vehicle = vehicleCheck.rows[0];
        if (vehicle.status !== 'AVAILABLE') {
            await client.query('ROLLBACK');
            client.release();
            return res.status(400).json({ success: false, message: `Vehicle is not available (current status: ${vehicle.status})` });
        }

        // Deactivate any existing active assignment for this driver
        // and reset the old vehicle status back to AVAILABLE
        const oldAssignment = await client.query(
            `UPDATE driver_vehicle_assignments
             SET is_active = FALSE, released_at = NOW()
             WHERE driver_id = $1 AND is_active = TRUE AND released_at IS NULL
             RETURNING vehicle_id`,
            [driver_id]
        );
        if (oldAssignment.rows.length > 0) {
            await client.query(
                `UPDATE vehicles SET status = 'AVAILABLE', updated_at = NOW()
                 WHERE id = $1 AND id != $2`,
                [oldAssignment.rows[0].vehicle_id, vehicle_id]
            );
        }

        // Create new assignment
        await client.query(
            `INSERT INTO driver_vehicle_assignments (driver_id, vehicle_id, is_active, assigned_at)
             VALUES ($1, $2, TRUE, NOW())`,
            [driver_id, vehicle_id]
        );

        // Mark vehicle as IN_USE
        await client.query(
            `UPDATE vehicles SET status = 'IN_USE', updated_at = NOW() WHERE id = $1`,
            [vehicle_id]
        );

        await client.query('COMMIT');

        // Return full assignment data (same shape as GET /:id/vehicle-assignment)
        const assignResult = await db.query(`
            SELECT
                dva.driver_id::text AS driver_id,
                COALESCE(NULLIF(TRIM(u.last_name), ''), 'Driver ' || dva.driver_id::text) AS driver_name,
                dva.vehicle_id::text AS vehicle_id,
                v.vehicle_number,
                v.model,
                v.vehicle_type,
                v.color,
                v.capacity,
                v.status AS vehicle_status,
                'In Use' AS status_display,
                dva.assigned_at
            FROM driver_vehicle_assignments dva
            LEFT JOIN users u ON u.id = dva.driver_id
            LEFT JOIN vehicles v ON v.id = dva.vehicle_id
            WHERE dva.driver_id = $1 AND dva.is_active = TRUE AND dva.released_at IS NULL
            ORDER BY dva.assigned_at DESC
            LIMIT 1
        `, [driver_id]);

        client.release();
        res.json({
            success: true,
            message: 'Vehicle assigned successfully',
            assignment: assignResult.rows[0] || null
        });
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        client.release();
        console.error('Error assigning vehicle to driver:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to assign vehicle to driver',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * POST /api/drivers/unassign-vehicle
 * Unassign vehicle from a driver
 */
export async function unassignVehicleFromDriver(req, res) {
    try {
        const db = await connectDB();
        const { driver_id } = req.body;

        if (!driver_id) {
            return res.status(400).json({
                success: false,
                message: 'Missing required field: driver_id'
            });
        }

        // Block unassignment if driver has active rides
        const activeCheck = await db.query(
            `SELECT COUNT(*) FROM ride_requests
             WHERE driver_id = $1
               AND status NOT IN ('COMPLETED', 'IDLE', 'CANCELLED')`,
            [driver_id]
        );
        const activeCount = parseInt(activeCheck.rows[0].count, 10);
        if (activeCount > 0) {
            return res.status(400).json({
                success: false,
                message: `Driver đang có ${activeCount} chuyến active. Không thể gỡ xe khi đang chạy chuyến.`
            });
        }

        // Use the stored function to unassign vehicle
        const result = await db.query(`
            SELECT unassign_vehicle_from_driver($1) as result
        `, [driver_id]);

        const unassignmentResult = result.rows[0].result;

        if (unassignmentResult.success) {
            res.json(unassignmentResult);
        } else {
            res.status(400).json(unassignmentResult);
        }
    } catch (error) {
        console.error('Error unassigning vehicle from driver:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to unassign vehicle from driver',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * GET /api/drivers/vehicle-assignments
 * Get all driver-vehicle assignments (for admin)
 */
export async function getAllDriverVehicleAssignments(req, res) {
    try {
        const db = await connectDB();

        const result = await db.query(`
            SELECT
                dva.driver_id::text AS driver_id,
                COALESCE(NULLIF(TRIM(u.last_name), ''), 'Driver ' || dva.driver_id::text) AS driver_name,
                dva.vehicle_id::text AS vehicle_id,
                v.vehicle_number,
                v.model,
                v.vehicle_type,
                v.color,
                v.capacity,
                v.status AS vehicle_status,
                CASE
                    WHEN v.status = 'IN_USE' THEN 'In Use'
                    WHEN v.status = 'AVAILABLE' THEN 'Ready'
                    WHEN v.status = 'MAINTENANCE' THEN 'Maintenance'
                    WHEN v.status = 'OUT_OF_SERVICE' THEN 'Out of Service'
                    ELSE 'Unknown'
                END AS status_display,
                dva.assigned_at
            FROM driver_vehicle_assignments dva
            LEFT JOIN users u ON u.id = dva.driver_id
            LEFT JOIN vehicles v ON v.id = dva.vehicle_id
            WHERE dva.is_active = TRUE
              AND dva.released_at IS NULL
            ORDER BY driver_name
        `);

        res.json({
            success: true,
            assignments: result.rows,
            total: result.rows.length
        });
    } catch (error) {
        console.error('Error fetching all driver vehicle assignments:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch driver vehicle assignments',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * GET /api/drivers/online-with-vehicles
 * Get online drivers with their assigned vehicles
 */
export async function getOnlineDriversWithVehicles(req, res) {
    try {
        const db = await connectDB();

        const result = await db.query(`
            SELECT
                dva.*,
                COALESCE(NULLIF(TRIM(u.last_name), ''), 'Driver ' || dva.driver_id::text) AS driver_name,
                CASE
                    WHEN dva.vehicle_id IS NOT NULL THEN 'Has Vehicle'
                    ELSE 'No Vehicle'
                END as assignment_status,
                u.current_lat,
                u.current_lng,
                u.location_updated_at
            FROM driver_vehicle_assignments dva
            INNER JOIN users u ON u.id = dva.driver_id
            WHERE dva.is_active = TRUE
              AND dva.released_at IS NULL
              AND u.current_lat IS NOT NULL
              AND u.current_lng IS NOT NULL
              AND u.location_updated_at > NOW() - INTERVAL '30 minutes'
            ORDER BY driver_name
        `);

        res.json({
            success: true,
            drivers: result.rows,
            total: result.rows.length
        });
    } catch (error) {
        console.error('Error fetching online drivers with vehicles:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch online drivers with vehicles',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * PUT /api/drivers/:id/vehicle-status
 * Update vehicle status for a driver (e.g., when starting/ending ride)
 */
export async function updateDriverVehicleStatus(req, res) {
    try {
        const db = await connectDB();
        const { id: driverId } = req.params;
        const { status } = req.body;

        if (!status || !['AVAILABLE', 'IN_USE', 'MAINTENANCE'].includes(status)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid status. Must be AVAILABLE, IN_USE, or MAINTENANCE'
            });
        }

        // Update vehicle status for the driver's assigned vehicle (via assignment table)
        const result = await db.query(`
            UPDATE vehicles
            SET status = $1, updated_at = NOW()
            WHERE id = (
                SELECT vehicle_id FROM driver_vehicle_assignments
                WHERE driver_id = $2 AND is_active = TRUE AND released_at IS NULL
                LIMIT 1
            )
            RETURNING *
        `, [status, driverId]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'No vehicle assigned to this driver'
            });
        }

        res.json({
            success: true,
            message: 'Vehicle status updated successfully',
            vehicle: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating driver vehicle status:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update vehicle status',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * GET /api/drivers/stats
 * Get driver and vehicle assignment statistics
 */
export async function getDriverStats(req, res) {
    try {
        const db = await connectDB();

        // Get driver assignment stats (only active assignments)
        const statsResult = await db.query(`
            SELECT
                COUNT(*) as total_drivers,
                COUNT(dva.vehicle_id) as drivers_with_vehicles,
                COUNT(*) - COUNT(dva.vehicle_id) as drivers_without_vehicles,
                COUNT(CASE WHEN v.status = 'IN_USE' THEN 1 END) as vehicles_in_use,
                COUNT(CASE WHEN v.status = 'AVAILABLE' THEN 1 END) as vehicles_available
            FROM driver_vehicle_assignments dva
            LEFT JOIN vehicles v ON v.id = dva.vehicle_id
            WHERE dva.is_active = TRUE AND dva.released_at IS NULL
        `);

        // Get online drivers count
        const onlineResult = await db.query(`
            SELECT COUNT(*) as online_drivers
            FROM users 
            WHERE role = 'DRIVER' 
              AND current_lat IS NOT NULL 
              AND current_lng IS NOT NULL
              AND location_updated_at > NOW() - INTERVAL '30 minutes'
        `);

        // Get vehicle type distribution
        const typeDistribution = await db.query(`
            SELECT 
                v.vehicle_type,
                COUNT(*) as assigned_count,
                ARRAY_AGG(COALESCE(NULLIF(TRIM(u.last_name), ''), 'Driver ' || dva.driver_id::text)) as driver_names
            FROM driver_vehicle_assignments dva
            INNER JOIN vehicles v ON v.id = dva.vehicle_id
            INNER JOIN users u ON u.id = dva.driver_id
            WHERE dva.vehicle_id IS NOT NULL
              AND dva.is_active = TRUE AND dva.released_at IS NULL
            GROUP BY v.vehicle_type
            ORDER BY v.vehicle_type
        `);

        res.json({
            success: true,
            stats: {
                overview: statsResult.rows[0],
                online: onlineResult.rows[0],
                by_vehicle_type: typeDistribution.rows
            }
        });
    } catch (error) {
        console.error('Error fetching driver stats:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch driver statistics',
            error: getUserFriendlyError(error)
        });
    }
}