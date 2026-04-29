/**
 * Vehicle Management API Endpoints
 * Manages InterContinental vehicle inventory
 */

import { connectDB } from '../config/database.js';
import { getUserFriendlyError } from './_utils/errorUtils.js';

/**
 * GET /api/vehicles
 * Fetch all vehicles with optional filtering
 */
export async function getVehicles(req, res) {
    try {
        const db = await connectDB();
        const { status, type, search } = req.query;

        let query = 'SELECT * FROM vehicles WHERE 1=1';
        const params = [];

        // Add filters
        if (status && status !== 'ALL') {
            query += ' AND status = $' + (params.length + 1);
            params.push(status);
        }

        if (type && type !== 'ALL') {
            query += ' AND vehicle_type = $' + (params.length + 1);
            params.push(type);
        }

        if (search) {
            query += ' AND (vehicle_number ILIKE $' + (params.length + 1) + 
                     ' OR model ILIKE $' + (params.length + 2) + 
                     ' OR color ILIKE $' + (params.length + 3) + ')';
            params.push(`%${search}%`, `%${search}%`, `%${search}%`);
        }

        query += ' ORDER BY vehicle_number';

        const result = await db.query(query, params);
        
        res.json({
            success: true,
            vehicles: result.rows,
            total: result.rows.length
        });
    } catch (error) {
        console.error('Error fetching vehicles:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch vehicles',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * POST /api/vehicles
 * Create a new vehicle
 */
export async function createVehicle(req, res) {
    try {
        const db = await connectDB();
        const {
            vehicle_number,
            model,
            vehicle_type,
            color,
            capacity,
            year_of_manufacture,
            status = 'AVAILABLE',
            remark
        } = req.body;

        // Validate required fields
        if (!vehicle_number || !model || !vehicle_type || !color || !capacity) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: vehicle_number, model, vehicle_type, color, capacity'
            });
        }

        // Check if vehicle number already exists
        const existingVehicle = await db.query(
            'SELECT id FROM vehicles WHERE vehicle_number = $1',
            [vehicle_number]
        );

        if (existingVehicle.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Vehicle number already exists'
            });
        }

        // Insert new vehicle
        const result = await db.query(
            `INSERT INTO vehicles (
                vehicle_number, model, vehicle_type, color, capacity, 
                year_of_manufacture, status, remark
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
            RETURNING *`,
            [vehicle_number, model, vehicle_type, color, capacity, year_of_manufacture, status, remark]
        );

        res.status(201).json({
            success: true,
            message: 'Vehicle created successfully',
            vehicle: result.rows[0]
        });
    } catch (error) {
        console.error('Error creating vehicle:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to create vehicle',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * PUT /api/vehicles/:id
 * Update an existing vehicle
 */
export async function updateVehicle(req, res) {
    try {
        const db = await connectDB();
        const { id } = req.params;
        const {
            vehicle_number,
            model,
            vehicle_type,
            color,
            capacity,
            year_of_manufacture,
            status,
            remark
        } = req.body;

        // Check if vehicle exists
        const existingVehicle = await db.query(
            'SELECT * FROM vehicles WHERE id = $1',
            [id]
        );

        if (existingVehicle.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Vehicle not found'
            });
        }

        // Check if new vehicle number conflicts with another vehicle
        if (vehicle_number && vehicle_number !== existingVehicle.rows[0].vehicle_number) {
            const conflictCheck = await db.query(
                'SELECT id FROM vehicles WHERE vehicle_number = $1 AND id != $2',
                [vehicle_number, id]
            );

            if (conflictCheck.rows.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Vehicle number already exists'
                });
            }
        }

        // Update vehicle
        const result = await db.query(
            `UPDATE vehicles SET 
                vehicle_number = COALESCE($1, vehicle_number),
                model = COALESCE($2, model),
                vehicle_type = COALESCE($3, vehicle_type),
                color = COALESCE($4, color),
                capacity = COALESCE($5, capacity),
                year_of_manufacture = COALESCE($6, year_of_manufacture),
                status = COALESCE($7, status),
                remark = COALESCE($8, remark),
                updated_at = NOW()
            WHERE id = $9 
            RETURNING *`,
            [vehicle_number, model, vehicle_type, color, capacity, year_of_manufacture, status, remark, id]
        );

        res.json({
            success: true,
            message: 'Vehicle updated successfully',
            vehicle: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating vehicle:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update vehicle',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * DELETE /api/vehicles/:id
 * Delete a vehicle
 */
export async function deleteVehicle(req, res) {
    try {
        const db = await connectDB();
        const { id } = req.params;

        // Check if vehicle exists
        const existingVehicle = await db.query(
            'SELECT * FROM vehicles WHERE id = $1',
            [id]
        );

        if (existingVehicle.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Vehicle not found'
            });
        }

        // Check if vehicle is currently assigned to an active driver
        const inUseCheck = await db.query(
            `SELECT COUNT(*) as count FROM driver_vehicle_assignments
             WHERE vehicle_id = $1 AND is_active = TRUE AND released_at IS NULL`,
            [id]
        );

        if (parseInt(inUseCheck.rows[0].count) > 0) {
            return res.status(400).json({
                success: false,
                message: 'Cannot delete vehicle: it is currently assigned to a driver'
            });
        }

        // Delete vehicle
        await db.query('DELETE FROM vehicles WHERE id = $1', [id]);

        res.json({
            success: true,
            message: 'Vehicle deleted successfully'
        });
    } catch (error) {
        console.error('Error deleting vehicle:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to delete vehicle',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * GET /api/vehicles/stats
 * Get vehicle statistics and summary
 */
export async function getVehicleStats(req, res) {
    try {
        const db = await connectDB();

        // Get overall stats
        const statsResult = await db.query(`
            SELECT 
                COUNT(*) as total_vehicles,
                COUNT(*) FILTER (WHERE status = 'AVAILABLE') as available,
                COUNT(*) FILTER (WHERE status = 'IN_USE') as in_use,
                COUNT(*) FILTER (WHERE status = 'MAINTENANCE') as maintenance,
                COUNT(*) FILTER (WHERE status = 'OUT_OF_SERVICE') as out_of_service,
                ROUND(AVG(capacity), 1) as avg_capacity,
                SUM(capacity) as total_capacity
            FROM vehicles
        `);

        // Get type breakdown
        const typeBreakdown = await db.query(`
            SELECT 
                vehicle_type,
                COUNT(*) as count,
                SUM(capacity) as total_capacity,
                ROUND(AVG(capacity), 1) as avg_capacity
            FROM vehicles 
            GROUP BY vehicle_type 
            ORDER BY vehicle_type
        `);

        // Get age distribution
        const ageDistribution = await db.query(`
            SELECT 
                CASE 
                    WHEN year_of_manufacture >= EXTRACT(YEAR FROM NOW()) - 3 THEN 'New (0-3 years)'
                    WHEN year_of_manufacture >= EXTRACT(YEAR FROM NOW()) - 7 THEN 'Recent (4-7 years)'
                    WHEN year_of_manufacture >= EXTRACT(YEAR FROM NOW()) - 12 THEN 'Mature (8-12 years)'
                    ELSE 'Aging (12+ years)'
                END as age_group,
                COUNT(*) as count
            FROM vehicles 
            WHERE year_of_manufacture IS NOT NULL
            GROUP BY age_group
            ORDER BY 
                CASE age_group
                    WHEN 'New (0-3 years)' THEN 1
                    WHEN 'Recent (4-7 years)' THEN 2
                    WHEN 'Mature (8-12 years)' THEN 3
                    ELSE 4
                END
        `);

        res.json({
            success: true,
            stats: {
                overall: statsResult.rows[0],
                by_type: typeBreakdown.rows,
                by_age: ageDistribution.rows
            }
        });
    } catch (error) {
        console.error('Error fetching vehicle stats:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch vehicle statistics',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * GET /api/vehicles/available
 * Get only available vehicles for assignment
 */
export async function getAvailableVehicles(req, res) {
    try {
        const db = await connectDB();
        const { min_capacity } = req.query;

        let query = `
            SELECT * FROM vehicles 
            WHERE status = 'AVAILABLE'
        `;
        const params = [];

        if (min_capacity) {
            query += ' AND capacity >= $' + (params.length + 1);
            params.push(parseInt(min_capacity));
        }

        query += ' ORDER BY capacity, vehicle_number';

        const result = await db.query(query, params);
        
        res.json({
            success: true,
            vehicles: result.rows,
            total: result.rows.length
        });
    } catch (error) {
        console.error('Error fetching available vehicles:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch available vehicles',
            error: getUserFriendlyError(error)
        });
    }
}

/**
 * GET /api/vehicles/average-capacity
 * Get the average capacity of available vehicles (floored to integer)
 */
export async function getAverageVehicleCapacity(req, res) {
    try {
        const db = await connectDB();

        const result = await db.query(`
            SELECT FLOOR(AVG(capacity)) as avg_capacity
            FROM vehicles
            WHERE status = 'AVAILABLE' AND capacity IS NOT NULL
        `);

        const avgCapacity = result.rows[0]?.avg_capacity
            ? parseInt(result.rows[0].avg_capacity)
            : 6; // fallback if no vehicles

        res.json({
            success: true,
            avgCapacity,
        });
    } catch (error) {
        console.error('Error fetching average vehicle capacity:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch average vehicle capacity',
            error: getUserFriendlyError(error)
        });
    }
}