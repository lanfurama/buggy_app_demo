import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
    Car,
    CheckCircle,
    AlertCircle,
    Wrench,
    XCircle,
    Calendar,
    RefreshCw,
    Truck,
    Settings,
    Search
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { useTranslation } from '../../contexts/LanguageContext';
import { useToast } from '../../hooks/useToast';

export interface Vehicle {
    id: string;
    vehicle_number: string;
    model: string;
    vehicle_type: string;
    color: string;
    capacity: number;
    year_of_manufacture?: number;
    status: 'AVAILABLE' | 'IN_USE' | 'MAINTENANCE' | 'OUT_OF_SERVICE';
    remark?: string;
    assigned_driver_id?: string;
    assigned_at?: string;
}

export interface DriverVehicleAssignment {
    driver_id: string;
    driver_name: string;
    vehicle_id?: string;
    vehicle_number?: string;
    model?: string;
    vehicle_type?: string;
    color?: string;
    capacity?: number;
    vehicle_status?: string;
    status_display?: string;
    assigned_at?: string;
}

interface VehicleSelectorProps {
    driverId: string;
    currentAssignment?: DriverVehicleAssignment | null;
    onAssignmentChange?: (assignment: DriverVehicleAssignment | null) => void;
    /** One-line summary + settings only (when assigned). */
    compact?: boolean;
    /** Smaller type and buttons for embedded fleet / list layouts. */
    dense?: boolean;
    /**
     * z-index for the vehicle-picker overlay (default z-[120]).
     * Use a higher value when this component sits under another overlay (e.g. a bottom sheet at z-[160]).
     */
    pickerZClass?: string;
    /** Hide model/color/type/capacity under the assigned vehicle (e.g. reception fleet list). */
    hideAssignmentMetadata?: boolean;
    /** Disable unassign button (e.g. driver has active rides). */
    disableUnassign?: boolean;
    /** Larger type and labeled rows (e.g. driver bottom sheet). */
    inSheet?: boolean;
}

export const VehicleSelector: React.FC<VehicleSelectorProps> = ({
    driverId,
    currentAssignment,
    onAssignmentChange,
    compact = false,
    dense = false,
    pickerZClass = 'z-[120]',
    hideAssignmentMetadata = false,
    disableUnassign = false,
    inSheet = false,
}) => {
    const { t } = useTranslation();
    const toast = useToast();
    const [showSelector, setShowSelector] = useState(false);
    const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(false);
    const [assigningVehicleId, setAssigningVehicleId] = useState<string | null>(null);
    const [unassigning, setUnassigning] = useState(false);
    const [showUnassignConfirm, setShowUnassignConfirm] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    // Load available vehicles when selector opens
    const fetchAvailableVehicles = async () => {
        try {
            setLoading(true);
            const response = await apiClient.get('/vehicles/available');
            setAvailableVehicles(response.vehicles || []);
        } catch (error) {
            console.error('Failed to fetch available vehicles:', error);
            setAvailableVehicles([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (showSelector) {
            setSearchQuery('');
            fetchAvailableVehicles();
        }
    }, [showSelector]);

    // Assign vehicle to driver
    const handleAssignVehicle = async (vehicleId: string) => {
        if (assigningVehicleId) return;
        try {
            setAssigningVehicleId(vehicleId);
            const response = await apiClient.post('/drivers/assign-vehicle', {
                driver_id: driverId,
                vehicle_id: vehicleId
            });

            if (response.success) {
                // Use assignment from response if available, otherwise fetch
                const assignment = response.assignment
                    ?? (await apiClient.get(`/drivers/${driverId}/vehicle-assignment`)).assignment;
                onAssignmentChange?.(assignment);
                setShowSelector(false);
                toast.success(t('driver_vehicle_assign_success'));
            } else {
                toast.error(response.message || t('driver_vehicle_assign_failed'));
            }
        } catch (error) {
            console.error('Failed to assign vehicle:', error);
            toast.error(t('driver_vehicle_assign_failed'));
        } finally {
            setAssigningVehicleId(null);
        }
    };

    // Unassign current vehicle
    const handleUnassignVehicle = async () => {
        if (!currentAssignment?.vehicle_id) return;
        try {
            setUnassigning(true);
            setShowUnassignConfirm(false);
            const response = await apiClient.post('/drivers/unassign-vehicle', {
                driver_id: driverId
            });

            if (response.success) {
                onAssignmentChange?.(null);
                toast.success(t('driver_vehicle_unassign_success'));
            } else {
                toast.error(response.message || t('driver_vehicle_unassign_failed'));
            }
        } catch (error) {
            console.error('Failed to unassign vehicle:', error);
            const msg = error instanceof Error && error.message?.trim() ? error.message.trim() : '';
            toast.error(msg || t('driver_vehicle_unassign_failed'));
        } finally {
            setUnassigning(false);
        }
    };

    const iconClass = dense ? 'w-3 h-3' : 'w-4 h-4';
    const getStatusIcon = (status: Vehicle['status']) => {
        switch (status) {
            case 'AVAILABLE': return <CheckCircle className={`${iconClass} text-green-500`} />;
            case 'IN_USE': return <Car className={`${iconClass} text-blue-500`} />;
            case 'MAINTENANCE': return <Wrench className={`${iconClass} text-yellow-500`} />;
            case 'OUT_OF_SERVICE': return <XCircle className={`${iconClass} text-red-500`} />;
            default: return <AlertCircle className={`${iconClass} text-gray-500`} />;
        }
    };

    const getStatusColor = (status: Vehicle['status'] | string) => {
        switch (status) {
            case 'AVAILABLE': return 'bg-green-100 text-green-800 border-green-200';
            case 'IN_USE': return 'bg-blue-100 text-blue-800 border-blue-200';
            case 'MAINTENANCE': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            case 'OUT_OF_SERVICE': return 'bg-red-100 text-red-800 border-red-200';
            default: return 'bg-gray-100 text-gray-800 border-gray-200';
        }
    };

    const getStatusLabel = (status: Vehicle['status'] | string) => {
        switch (status) {
            case 'AVAILABLE': return t('driver_vehicle_status_available');
            case 'IN_USE': return t('driver_vehicle_status_in_use');
            case 'MAINTENANCE': return t('driver_vehicle_status_maintenance');
            case 'OUT_OF_SERVICE': return t('driver_vehicle_status_out_of_service');
            default: return status;
        }
    };

    const filteredVehicles = useMemo(() => searchQuery.trim()
        ? availableVehicles.filter(v =>
            v.vehicle_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
            v.model.toLowerCase().includes(searchQuery.toLowerCase())
          )
        : availableVehicles,
        [availableVehicles, searchQuery]
    );

    if (compact && currentAssignment?.vehicle_id) {
        return (
            <div className={`flex items-center bg-emerald-50 border border-emerald-200 rounded-lg ${dense ? 'gap-1.5 p-1.5' : 'gap-2 p-2'}`}>
                <Truck className={dense ? 'w-3.5 h-3.5 text-emerald-600 flex-shrink-0' : 'w-4 h-4 text-emerald-600'} />
                <div className="flex-1 min-w-0">
                    <div className={`font-medium text-emerald-800 truncate ${dense ? 'text-[10px] md:text-xs' : 'text-sm'}`}>
                        {currentAssignment.vehicle_number}
                    </div>
                    {!hideAssignmentMetadata && (
                        <div className={`text-emerald-600 ${dense ? 'text-[9px] md:text-[10px]' : 'text-xs'}`}>
                            {currentAssignment.model} • {currentAssignment.capacity} {t('driver_vehicle_seats')}
                        </div>
                    )}
                </div>
                <button
                    type="button"
                    onClick={() => setShowSelector(true)}
                    className={`text-emerald-600 hover:bg-emerald-100 rounded transition-colors ${dense ? 'p-0.5' : 'p-1'}`}
                    title={t('driver_vehicle_change')}
                >
                    <Settings className={dense ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
                </button>
            </div>
        );
    }

    const assignedCardClass = inSheet && !dense
        ? 'bg-emerald-50 border border-emerald-200 rounded-2xl p-3 shadow-sm'
        : dense
        ? 'bg-emerald-50 border border-emerald-200 rounded-md p-2'
        : 'bg-emerald-50 border border-emerald-200 rounded-lg p-4';
    const assignedHeaderMb = dense ? 'mb-2' : inSheet ? 'mb-2' : 'mb-3';
    const titleCurrent = dense
        ? 'text-[10px] md:text-xs font-semibold text-emerald-800 leading-tight'
        : inSheet
        ? 'text-lg font-semibold text-emerald-900'
        : 'font-semibold text-emerald-800';
    const badgeClass = dense
        ? 'gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-medium border'
        : inSheet
        ? 'gap-1.5 px-2 py-1 rounded-full text-sm font-medium border'
        : 'gap-1 px-2 py-1 rounded-full text-xs font-medium border';
    const truckLg = dense ? 'w-4 h-4 text-emerald-600' : inSheet ? 'w-7 h-7 text-emerald-600' : 'w-5 h-5 text-emerald-600';
    const vehicleNumClass = dense
        ? 'font-medium text-emerald-800 text-[11px] md:text-xs'
        : inSheet
        ? 'text-2xl font-bold text-emerald-900 tracking-tight'
        : 'font-medium text-emerald-800';
    const gridClass = dense
        ? 'grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] md:text-xs'
        : 'grid grid-cols-2 gap-4 text-sm';
    const assignedAtRow = dense
        ? 'flex items-center gap-1 text-[9px] text-gray-500 mt-1'
        : inSheet
        ? 'flex items-center gap-2 text-sm text-gray-600 mt-3 pt-3 border-t border-emerald-200/80'
        : 'flex items-center gap-1 text-xs text-gray-500 mt-2';
    const calIc = dense ? 'w-2.5 h-2.5' : inSheet ? 'w-4 h-4 flex-shrink-0' : 'w-3 h-3';
    const btnRow = dense ? 'flex gap-1.5 mt-2' : inSheet ? 'flex gap-2 mt-3' : 'flex gap-2 mt-4';
    const btnPrimary = dense
        ? 'flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 px-2 rounded-md transition-colors text-[10px] md:text-xs font-medium min-h-[36px] touch-manipulation'
        : inSheet
        ? 'flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-3 rounded-xl transition-colors text-base font-semibold min-h-[44px] touch-manipulation'
        : 'flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-lg transition-colors text-sm';
    const btnSecondary = dense
        ? 'bg-gray-300 hover:bg-gray-400 text-gray-700 py-1.5 px-2 rounded-md transition-colors text-[10px] md:text-xs font-medium disabled:opacity-50 min-h-[36px] touch-manipulation'
        : inSheet
        ? 'bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 px-3 rounded-xl transition-colors text-base font-semibold disabled:opacity-50 min-h-[44px] touch-manipulation'
        : 'bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg transition-colors text-sm disabled:opacity-50';
    const confirmBox = dense
        ? 'mt-2 p-2 bg-red-50 border border-red-200 rounded-md'
        : 'mt-4 p-3 bg-red-50 border border-red-200 rounded-lg';
    const confirmText = dense ? 'text-[10px] text-red-700 mb-2' : 'text-sm text-red-700 mb-3';
    const confirmBtns = dense
        ? 'flex gap-1.5'
        : 'flex gap-2';
    const confirmYes = dense
        ? 'flex-1 bg-red-600 hover:bg-red-700 text-white py-1.5 px-2 rounded-md text-[10px] font-medium transition-colors disabled:opacity-50 min-h-[36px] touch-manipulation'
        : 'flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-3 rounded-lg text-sm transition-colors disabled:opacity-50';
    const confirmNo = dense
        ? 'flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-1.5 px-2 rounded-md text-[10px] transition-colors min-h-[36px] touch-manipulation'
        : 'flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 px-3 rounded-lg text-sm transition-colors';

    const emptyBox = dense
        ? 'bg-gray-50 border border-gray-200 rounded-md p-2 text-center'
        : 'bg-gray-50 border border-gray-200 rounded-lg p-4 text-center';
    const emptyIcon = dense ? 'w-5 h-5 text-gray-400 mx-auto mb-1' : 'w-8 h-8 text-gray-400 mx-auto mb-2';
    const emptyText = dense
        ? 'text-gray-600 mb-2 text-[10px] md:text-xs'
        : 'text-gray-600 mb-3';
    const emptyBtn = dense
        ? 'bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 px-3 rounded-md transition-colors text-[10px] md:text-xs font-medium'
        : 'bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-lg transition-colors';

    const modalPad = dense ? 'p-3' : 'p-4';
    const modalHeadMb = dense ? 'mb-2' : 'mb-3';
    const modalTitle = dense ? 'text-base font-bold' : 'text-lg font-bold';
    const modalIconBtn = dense ? 'p-1.5' : 'p-2';
    const modalIco = dense ? 'w-3.5 h-3.5' : 'w-4 h-4';
    const searchIn = dense
        ? 'w-full pl-8 pr-2 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500'
        : 'w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500';
    const searchIcoLeft = dense ? 'left-2.5' : 'left-3';
    const listVGap = dense ? 'space-y-2' : 'space-y-3';
    const vehCard = dense
        ? 'border border-gray-200 rounded-md p-2 hover:shadow-md transition-shadow'
        : 'border border-gray-200 rounded-lg p-3 hover:shadow-md transition-shadow';
    const vehTitle = dense ? 'font-medium text-gray-900 text-sm' : 'font-medium text-gray-900';
    const vehBadge = dense
        ? 'flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium border'
        : 'flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border';
    const vehMeta = dense ? 'text-xs text-gray-600 mb-2' : 'text-sm text-gray-600 mb-3';
    const vehAssignBtn = dense
        ? 'w-full py-1.5 px-3 rounded-md transition-colors text-xs font-medium'
        : 'w-full py-2 px-4 rounded-lg transition-colors text-sm font-medium';
    const spinIco = dense ? 'w-3.5 h-3.5' : 'w-4 h-4';

    return (
        <div className={dense ? 'space-y-2' : inSheet ? 'space-y-3' : 'space-y-4'}>
            {/* Current Assignment */}
            {currentAssignment?.vehicle_id ? (
                <div className={assignedCardClass}>
                    <div className={`flex items-start justify-between ${assignedHeaderMb}`}>
                        <h3 className={titleCurrent}>{t('driver_vehicle_current')}</h3>
                        <div className={`flex items-center ${badgeClass} ${getStatusColor(currentAssignment.vehicle_status || 'IN_USE')}`}>
                            {getStatusIcon(currentAssignment.vehicle_status as Vehicle['status'] || 'IN_USE')}
                            {getStatusLabel((currentAssignment.vehicle_status as Vehicle['status']) || 'IN_USE')}
                        </div>
                    </div>

                    <div className={dense ? 'space-y-1' : inSheet ? 'space-y-3' : 'space-y-2'}>
                        <div className="flex items-center gap-2">
                            <Truck className={truckLg} />
                            <span className={vehicleNumClass}>
                                {currentAssignment.vehicle_number}
                            </span>
                        </div>
                        {!hideAssignmentMetadata && (
                            inSheet && !dense ? (
                                <div className="space-y-2">
                                    <div className="rounded-xl bg-white/60 border border-emerald-100/80 p-2.5">
                                        <div className="text-xs font-medium uppercase tracking-wide text-emerald-700/90">
                                            {t('driver_vehicle_model')}
                                        </div>
                                        <div className="mt-0.5 text-lg font-medium text-gray-900">
                                            {currentAssignment.model}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div className="rounded-xl bg-white/60 border border-emerald-100/80 p-2.5">
                                            <div className="text-xs font-medium uppercase tracking-wide text-emerald-700/90">
                                                {t('driver_vehicle_color')}
                                            </div>
                                            <div className="mt-0.5 text-base font-medium text-gray-900">
                                                {currentAssignment.color}
                                            </div>
                                        </div>
                                        <div className="rounded-xl bg-white/60 border border-emerald-100/80 p-2.5">
                                            <div className="text-xs font-medium uppercase tracking-wide text-emerald-700/90">
                                                {t('driver_vehicle_type')}
                                            </div>
                                            <div className="mt-0.5 text-base font-medium text-gray-900">
                                                {currentAssignment.vehicle_type}{t('driver_vehicle_seater')}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className={gridClass}>
                                    <div>
                                        <span className="text-gray-600">{t('driver_vehicle_model')}</span> {currentAssignment.model}
                                    </div>
                                    <div>
                                        <span className="text-gray-600">{t('driver_vehicle_color')}</span> {currentAssignment.color}
                                    </div>
                                    <div className={dense ? '' : 'col-span-2'}>
                                        <span className="text-gray-600">{t('driver_vehicle_type')}</span> {currentAssignment.vehicle_type}{t('driver_vehicle_seater')}
                                    </div>
                                </div>
                            )
                        )}
                        {currentAssignment.assigned_at && (
                            <div className={assignedAtRow}>
                                <Calendar className={calIc} />
                                {t('driver_vehicle_assigned_at')} {new Date(currentAssignment.assigned_at).toLocaleString()}
                            </div>
                        )}
                    </div>

                    {/* Unassign confirmation */}
                    {showUnassignConfirm ? (
                        <div className={confirmBox}>
                            <p className={confirmText}>{t('driver_vehicle_unassign_confirm')}</p>
                            <div className={confirmBtns}>
                                <button
                                    type="button"
                                    onClick={handleUnassignVehicle}
                                    disabled={unassigning}
                                    className={confirmYes}
                                >
                                    {unassigning ? t('driver_vehicle_unassigning') : t('driver_vehicle_unassign_confirm_yes')}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowUnassignConfirm(false)}
                                    className={confirmNo}
                                >
                                    {t('driver_vehicle_unassign_confirm_cancel')}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className={btnRow}>
                            <button
                                type="button"
                                onClick={() => setShowSelector(true)}
                                className={btnPrimary}
                            >
                                {t('driver_vehicle_switch')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowUnassignConfirm(true)}
                                disabled={unassigning || disableUnassign}
                                className={btnSecondary}
                                title={disableUnassign ? 'Không thể gỡ xe khi driver đang có chuyến active' : undefined}
                            >
                                {t('driver_vehicle_unassign')}
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                <div className={emptyBox}>
                    <Truck className={emptyIcon} />
                    <p className={emptyText}>{t('driver_vehicle_no_assignment')}</p>
                    <button
                        type="button"
                        onClick={() => setShowSelector(true)}
                        className={emptyBtn}
                    >
                        {t('driver_vehicle_select')}
                    </button>
                </div>
            )}

            {/* Vehicle picker: portal avoids position:fixed being clipped/centered relative to transformed ancestors (e.g. bottom sheets). */}
            {showSelector &&
                createPortal(
                    <div
                        className={`fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center sm:p-4 ${pickerZClass}`}
                        role="dialog"
                        aria-modal="true"
                        onClick={() => setShowSelector(false)}
                    >
                        <div
                            className="bg-white rounded-t-2xl sm:rounded-lg max-w-md w-full max-h-[88dvh] sm:max-h-[80vh] flex flex-col shadow-xl"
                            onClick={e => e.stopPropagation()}
                        >
                        {/* Drag handle for mobile */}
                        <div className="sm:hidden flex justify-center pt-2 pb-1">
                            <div className="w-10 h-1 bg-gray-300 rounded-full" />
                        </div>
                        <div className={`${modalPad} border-b border-gray-200 flex-shrink-0`}>
                            <div className={`flex items-center justify-between ${modalHeadMb}`}>
                                <h2 className={modalTitle}>{t('driver_vehicle_select_title')}</h2>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={fetchAvailableVehicles}
                                        disabled={loading}
                                        className={`${modalIconBtn} text-gray-500 hover:text-gray-700 disabled:opacity-50`}
                                    >
                                        <RefreshCw className={`${modalIco} ${loading ? 'animate-spin' : ''}`} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowSelector(false)}
                                        className={`${modalIconBtn} text-gray-500 hover:text-gray-700`}
                                    >
                                        <XCircle className={modalIco} />
                                    </button>
                                </div>
                            </div>
                            {/* Search input */}
                            <div className="relative">
                                <Search className={`${modalIco} absolute ${searchIcoLeft} top-1/2 -translate-y-1/2 text-gray-400`} />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    placeholder={t('driver_vehicle_filter_placeholder')}
                                    className={searchIn}
                                />
                            </div>
                        </div>

                        <div className={`${modalPad} overflow-y-auto`}>
                            {loading ? (
                                <div className={`text-center ${dense ? 'py-6' : 'py-8'}`}>
                                    <RefreshCw className={`${dense ? 'w-5 h-5' : 'w-6 h-6'} animate-spin text-emerald-600 mx-auto mb-2`} />
                                    <p className={dense ? 'text-gray-600 text-xs' : 'text-gray-600'}>{t('driver_vehicle_loading')}</p>
                                </div>
                            ) : filteredVehicles.length === 0 ? (
                                <div className={`text-center ${dense ? 'py-6' : 'py-8'}`}>
                                    <Car className={`${dense ? 'w-6 h-6' : 'w-8 h-8'} text-gray-400 mx-auto mb-2`} />
                                    <p className={dense ? 'text-gray-600 text-xs' : 'text-gray-600'}>
                                        {searchQuery.trim() ? `"${searchQuery}" — ${t('driver_vehicle_none_available')}` : t('driver_vehicle_none_available')}
                                    </p>
                                </div>
                            ) : (
                                <div className={listVGap}>
                                    {filteredVehicles.map((vehicle) => {
                                        const isThisAssigning = assigningVehicleId === vehicle.id;
                                        const isAnyAssigning = assigningVehicleId !== null;
                                        return (
                                            <div key={vehicle.id} className={vehCard}>
                                                <div className={`flex items-center justify-between ${dense ? 'mb-1' : 'mb-2'}`}>
                                                    <h3 className={vehTitle}>{vehicle.vehicle_number}</h3>
                                                    <div className={`${vehBadge} ${getStatusColor(vehicle.status)}`}>
                                                        {getStatusIcon(vehicle.status)}
                                                        {getStatusLabel(vehicle.status)}
                                                    </div>
                                                </div>

                                                <div className={vehMeta}>
                                                    {vehicle.model} • {vehicle.color} • {vehicle.capacity} {t('driver_vehicle_passengers')}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => handleAssignVehicle(vehicle.id)}
                                                    disabled={isAnyAssigning || vehicle.status !== 'AVAILABLE'}
                                                    className={`${vehAssignBtn}
                                                        ${isThisAssigning
                                                            ? 'bg-emerald-400 text-white cursor-wait'
                                                            : vehicle.status !== 'AVAILABLE'
                                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                                : 'bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-50 disabled:cursor-not-allowed'
                                                        }`}
                                                >
                                                    {isThisAssigning
                                                        ? <span className="flex items-center justify-center gap-2">
                                                            <RefreshCw className={`${spinIco} animate-spin`} />
                                                            {t('driver_vehicle_assigning')}
                                                          </span>
                                                        : t('driver_vehicle_assign')
                                                    }
                                                </button>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </div>
                </div>,
                    document.body
                )}
        </div>
    );
};
