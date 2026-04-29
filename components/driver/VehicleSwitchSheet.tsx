import React from 'react';
import { X } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { DriverVehicleAssignment, VehicleSelector } from './VehicleSelector';

interface VehicleSwitchSheetProps {
    isOpen: boolean;
    onClose: () => void;
    driverId: string;
    currentAssignment?: DriverVehicleAssignment | null;
    onAssignmentChange: (assignment: DriverVehicleAssignment | null) => void;
}

export const VehicleSwitchSheet: React.FC<VehicleSwitchSheetProps> = ({
    isOpen,
    onClose,
    driverId,
    currentAssignment,
    onAssignmentChange,
}) => {
    const { t } = useTranslation();

    if (!isOpen) return null;

    const handleAssignmentChange = (assignment: DriverVehicleAssignment | null) => {
        onAssignmentChange(assignment);
        onClose();
    };

    return (
        <>
            <div
                className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[150] transition-opacity"
                onClick={onClose}
            />
            <div
                className="fixed inset-x-0 bottom-0 z-[160] bg-white rounded-t-[28px] shadow-2xl flex flex-col"
                style={{ maxHeight: '90dvh', paddingBottom: 'env(safe-area-inset-bottom)' }}
            >
                <div className="flex-shrink-0 pt-3 pb-3 px-5 border-b border-gray-100">
                    <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-3" />
                    <div className="flex items-center justify-between">
                        <div>
                            <span className="font-barlow text-[10px] font-semibold text-emerald-600 uppercase tracking-[0.2em]">
                                Fleet
                            </span>
                            <h2 className="font-instrument italic text-[26px] leading-tight tracking-[-0.02em] text-[#0a0a0a]">
                                {t('driver_vehicle_assignment_section')}
                            </h2>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-10 h-10 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center touch-manipulation"
                        >
                            <X size={18} strokeWidth={2.5} />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 pt-3 pb-4">
                    <VehicleSelector
                        driverId={driverId}
                        currentAssignment={currentAssignment}
                        onAssignmentChange={handleAssignmentChange}
                        pickerZClass="z-[170]"
                        inSheet
                    />
                </div>
            </div>
        </>
    );
};
