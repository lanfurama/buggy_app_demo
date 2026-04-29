import React, { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../../services/apiClient';
import { useTranslation } from '../../contexts/LanguageContext';
import { VehicleSelector, type DriverVehicleAssignment } from './VehicleSelector';

interface FleetDriverVehicleAssignmentPanelProps {
    driverId: string;
    /** When true, disables unassign vehicle (driver has active rides). */
    hasActiveRides?: boolean;
}

/**
 * Same vehicle assignment UI as DriverProfileModal, for reception/fleet driver list.
 */
export const FleetDriverVehicleAssignmentPanel: React.FC<FleetDriverVehicleAssignmentPanelProps> = ({
    driverId,
    hasActiveRides = false,
}) => {
    const { t } = useTranslation();
    const [assignment, setAssignment] = useState<DriverVehicleAssignment | null | undefined>(undefined);
    const [loadError, setLoadError] = useState(false);

    const fetchAssignment = useCallback(async () => {
        if (!driverId) {
            setAssignment(null);
            return;
        }
        try {
            setLoadError(false);
            const response = await apiClient.get<{ assignment?: DriverVehicleAssignment | null }>(
                `/drivers/${driverId}/vehicle-assignment`,
            );
            setAssignment(response?.assignment ?? null);
        } catch {
            setLoadError(true);
            setAssignment(null);
        }
    }, [driverId]);

    useEffect(() => {
        void fetchAssignment();
    }, [fetchAssignment]);

    const onAssignmentChange = useCallback((next: DriverVehicleAssignment | null) => {
        setAssignment(next);
    }, []);

    if (assignment === undefined && !loadError) {
        return (
            <div className="border-t border-gray-200/80 pt-1.5 mt-1">
                <h4 className="text-[11px] font-semibold text-gray-600 uppercase tracking-wide mb-1">
                    {t('driver_vehicle_assignment_section')}
                </h4>
                <p className="text-xs text-gray-400">…</p>
            </div>
        );
    }

    return (
        <div className="border-t border-gray-200/80 pt-1.5 mt-1">
            <h4 className="text-[11px] font-semibold text-gray-600 uppercase tracking-wide mb-1">
                {t('driver_vehicle_assignment_section')}
            </h4>
            {loadError ? (
                <p className="text-xs text-amber-700">{t('driver_vehicle_load_error')}</p>
            ) : (
                <VehicleSelector
                    driverId={driverId}
                    currentAssignment={assignment ?? null}
                    onAssignmentChange={onAssignmentChange}
                    dense
                    hideAssignmentMetadata
                    disableUnassign={hasActiveRides}
                />
            )}
        </div>
    );
};
