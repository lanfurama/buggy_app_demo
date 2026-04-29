import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../../services/apiClient';
import { DriverVehicleAssignment } from '../VehicleSelector';

export const useVehicleAssignment = (driverId: string | null) => {
    const [assignment, setAssignment] = useState<DriverVehicleAssignment | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Fetch current vehicle assignment
    const fetchAssignment = useCallback(async () => {
        if (!driverId) {
            setAssignment(null);
            return;
        }

        try {
            setLoading(true);
            setError(null);
            const response = await apiClient.get(`/drivers/${driverId}/vehicle-assignment`);
            setAssignment(response.assignment);
        } catch (err) {
            console.error('Failed to fetch vehicle assignment:', err);
            setError('failed_load_vehicle_assignment');
            setAssignment(null);
        } finally {
            setLoading(false);
        }
    }, [driverId]);

    // Initial load
    useEffect(() => {
        fetchAssignment();
    }, [fetchAssignment]);

    // Handle assignment change (from VehicleSelector)
    const handleAssignmentChange = useCallback((newAssignment: DriverVehicleAssignment | null) => {
        setAssignment(newAssignment);
    }, []);

    return {
        assignment,
        loading,
        error,
        handleAssignmentChange,
    };
};