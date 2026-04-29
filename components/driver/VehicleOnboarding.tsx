import React, { useState, useEffect, useMemo } from 'react';
import { Truck, Car, CheckCircle, RefreshCw, AlertCircle, Wrench, XCircle, Search, LogOut } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { apiClient } from '../../services/apiClient';
import { useToast } from '../../hooks/useToast';
import { Vehicle, DriverVehicleAssignment } from './VehicleSelector';
import { useDriverVoice } from './hooks/useDriverVoice';

interface VehicleOnboardingProps {
    driverId: string;
    driverName: string;
    onAssignmentSuccess: (assignment: DriverVehicleAssignment) => void;
    onLogout?: () => void;
}

export const VehicleOnboarding: React.FC<VehicleOnboardingProps> = ({
    driverId,
    driverName,
    onAssignmentSuccess,
    onLogout,
}) => {
    const { t } = useTranslation();
    const toast = useToast();
    const { announceRideEvent, stopAnnouncement } = useDriverVoice();

    // Welcome voice loop — stops on unmount (when vehicle is selected)
    useEffect(() => {
        announceRideEvent('WELCOME_SELECT_VEHICLE');
        return () => stopAnnouncement();
    }, [announceRideEvent, stopAnnouncement]);
    const [availableVehicles, setAvailableVehicles] = useState<Vehicle[]>([]);
    const [loading, setLoading] = useState(false);
    const [assigningVehicleId, setAssigningVehicleId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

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
        fetchAvailableVehicles();
    }, []);

    const handleAssignVehicle = async (vehicleId: string) => {
        if (assigningVehicleId) return;
        try {
            setAssigningVehicleId(vehicleId);
            const response = await apiClient.post('/drivers/assign-vehicle', {
                driver_id: driverId,
                vehicle_id: vehicleId
            });

            if (response.success) {
                const assignment = response.assignment
                    ?? (await apiClient.get(`/drivers/${driverId}/vehicle-assignment`)).assignment;
                toast.success(t('driver_vehicle_assign_success'));
                onAssignmentSuccess(assignment);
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

    const getStatusIcon = (status: Vehicle['status']) => {
        switch (status) {
            case 'AVAILABLE': return <CheckCircle className="w-4 h-4 text-green-500" />;
            case 'IN_USE': return <Car className="w-4 h-4 text-blue-500" />;
            case 'MAINTENANCE': return <Wrench className="w-4 h-4 text-yellow-500" />;
            case 'OUT_OF_SERVICE': return <XCircle className="w-4 h-4 text-red-500" />;
            default: return <AlertCircle className="w-4 h-4 text-gray-500" />;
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

    return (
        <div className="fixed inset-0 bg-gradient-to-br from-emerald-50 via-teal-50 to-white z-50 flex flex-col">
            <div
                className="px-3 pb-2.5 sm:px-4 sm:pb-3 bg-white/80 backdrop-blur-md shadow-sm border-b border-gray-100 rounded-b-2xl relative z-10"
                style={{ paddingTop: 'max(0.5rem, calc(0.35rem + env(safe-area-inset-top, 0px)))' }}
            >
                <div className="flex items-center gap-2.5 mb-1.5">
                    <div className="w-10 h-10 shrink-0 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
                        <Truck size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 tracking-tight leading-snug">
                            {t('welcome_back')}
                            <span className="block text-emerald-600 truncate">{driverName}</span>
                        </h1>
                    </div>
                    {onLogout && (
                        <button
                            type="button"
                            onClick={onLogout}
                            className="flex shrink-0 items-center justify-center w-9 h-9 rounded-xl text-red-400 bg-red-50 border border-red-100"
                            title={t('logout')}
                            aria-label={t('logout')}
                        >
                            <LogOut size={16} />
                        </button>
                    )}
                </div>
                <p className="text-gray-700 mb-2 font-medium text-sm sm:text-base leading-snug">
                    {t('driver_onboarding_select_vehicle')}
                </p>

                <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder={t('driver_vehicle_filter_placeholder')}
                        className="w-full pl-10 pr-3 py-2 text-base bg-gray-50 border border-gray-200 text-gray-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white shadow-inner"
                    />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 sm:p-3 pb-safe relative">
                <div className="absolute top-2 right-2 z-20">
                    <button
                        type="button"
                        onClick={fetchAvailableVehicles}
                        disabled={loading}
                        className="p-2 bg-white/80 backdrop-blur-sm shadow-sm rounded-full text-emerald-600 disabled:opacity-50 border border-emerald-100"
                    >
                        <RefreshCw className={`w-4 h-4 sm:w-5 sm:h-5 ${loading ? 'animate-spin' : ''}`} />
                    </button>
                </div>

                {loading ? (
                    <div className="flex flex-col items-center justify-center h-full space-y-4">
                        <div className="w-16 h-16 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin"></div>
                        <p className="text-emerald-700 font-medium animate-pulse">{t('driver_vehicle_loading')}</p>
                    </div>
                ) : filteredVehicles.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-center px-4">
                        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                            <Car className="w-10 h-10 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                            {searchQuery.trim() ? t('driver_vehicle_no_results') : t('driver_vehicle_none_available')}
                        </h3>
                        <p className="text-gray-500 text-sm">
                            {searchQuery.trim() ? t('driver_vehicle_no_results_desc').replace('{query}', searchQuery) : t('driver_vehicle_none_available_desc')}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {filteredVehicles.map((vehicle) => {
                            const isThisAssigning = assigningVehicleId === vehicle.id;
                            const isAnyAssigning = assigningVehicleId !== null;
                            const isAvailable = vehicle.status === 'AVAILABLE';

                            return (
                                <div
                                    key={vehicle.id}
                                    className={`bg-white rounded-2xl p-3 border-2 ${
                                        isAvailable
                                            ? 'border-emerald-100/80 shadow-sm'
                                            : 'border-gray-100 shadow-sm opacity-75 grayscale-[30%]'
                                    }`}>
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <div className={`w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl flex items-center justify-center ${
                                                isAvailable ? 'bg-emerald-100 text-emerald-600' : 'bg-gray-100 text-gray-500'
                                            }`}>
                                                <Truck className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
                                            </div>
                                            <div className="min-w-0">
                                                <h3 className="font-bold text-xl sm:text-2xl text-gray-900 leading-tight tracking-tight truncate">
                                                    {vehicle.vehicle_number}
                                                </h3>
                                                <p className="text-sm sm:text-base text-gray-600 font-medium truncate mt-0.5">
                                                    {vehicle.model}
                                                </p>
                                            </div>
                                        </div>
                                        <div className={`shrink-0 flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold border ${getStatusColor(vehicle.status)}`}>
                                            {getStatusIcon(vehicle.status)}
                                            <span className="max-w-[5.5rem] truncate sm:max-w-none">{getStatusLabel(vehicle.status)}</span>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-2 mb-2.5">
                                        <div className="rounded-xl bg-gray-50 border border-gray-100/90 p-2 flex items-start gap-2 min-w-0">
                                            <div
                                                className="w-8 h-8 rounded-lg bg-white flex items-center justify-center border border-gray-200/80 shadow-inner shrink-0 mt-0.5"
                                                aria-hidden
                                            >
                                                <div
                                                    className="w-3.5 h-3.5 rounded-full border border-white/50 shadow-sm"
                                                    style={{ backgroundColor: vehicle.color || '#d1d5db' }}
                                                />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                    {t('driver_vehicle_color')}
                                                </div>
                                                <p className="text-sm sm:text-base font-semibold text-gray-900 capitalize leading-tight mt-0.5">
                                                    {vehicle.color}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="rounded-xl bg-gray-50 border border-gray-100/90 p-2 min-w-0">
                                            <div className="text-[10px] sm:text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                {t('driver_vehicle_type')}
                                            </div>
                                            <p className="text-sm sm:text-base font-semibold text-gray-900 leading-tight mt-0.5">
                                                {vehicle.vehicle_type}
                                                {t('driver_vehicle_seater')}
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        disabled={isAnyAssigning || !isAvailable}
                                        className={`w-full py-2.5 px-3 rounded-xl font-semibold text-base min-h-[44px] flex items-center justify-center gap-2 touch-manipulation ${
                                            isThisAssigning
                                                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-200'
                                                : isAvailable
                                                    ? 'bg-gray-900 text-white'
                                                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        }`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleAssignVehicle(vehicle.id);
                                        }}
                                    >
                                        {isThisAssigning ? (
                                            <>
                                                <RefreshCw className="w-5 h-5 animate-spin" />
                                                {t('driver_vehicle_assigning')}
                                            </>
                                        ) : (
                                            t('driver_vehicle_assign')
                                        )}
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};
