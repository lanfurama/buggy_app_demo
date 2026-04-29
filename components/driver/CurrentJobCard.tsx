import React, { useMemo, useState } from 'react';
import { Navigation, Loader2, Truck, LocateFixed, Pencil, ArrowUpRight } from 'lucide-react';
import SearchableLocationInput from './SearchableLocationInput';
import { useTranslation } from '../../contexts/LanguageContext';
import { RideRequest, BuggyStatus, Location } from '../../types';
import type { DriverVehicleAssignment } from './VehicleSelector';
import { DriverNavigationMap } from './DriverNavigationMap';
import { useDriverLocation } from '../../hooks/useDriverLocation';
import { resolveLocationCoordinates } from '../../services/locationService';
import { displayDestination } from './utils/rideUtils';

interface CurrentJobCardProps {
    ride: RideRequest;
    loadingAction: string | null;
    onPickUp: (id: string) => void;
    onComplete: (id: string) => void;
    onUpdateDestination?: (rideId: string, destination: string) => void;
    vehicleAssignment?: DriverVehicleAssignment | null;
    locations: Location[];
}

export const CurrentJobCard: React.FC<CurrentJobCardProps> = React.memo(({
    ride,
    loadingAction,
    onPickUp,
    onComplete,
    onUpdateDestination,
    vehicleAssignment,
    locations
}) => {
    const { t } = useTranslation();
    const [editingDest, setEditingDest] = useState(false);
    const isPickingUp = loadingAction === `pickup-${ride.id}`;
    const isCompleting = loadingAction === `complete-${ride.id}`;
    const canPickUp = ride.status === BuggyStatus.ARRIVING || ride.status === BuggyStatus.ASSIGNED;

    const driverLocation = useDriverLocation(ride);

    const pickupCoords = useMemo(() =>
        resolveLocationCoordinates(ride.pickup, locations),
    [ride.pickup, locations]);

    const destCoords = useMemo(() =>
        resolveLocationCoordinates(ride.destination, locations),
    [ride.destination, locations]);

    const handlePrimaryAction = () => {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try { navigator.vibrate(canPickUp ? 40 : [50, 30, 50]); } catch { /* noop */ }
        }
        if (canPickUp) {
            onPickUp(ride.id);
        } else {
            onComplete(ride.id);
        }
    };

    const primaryLabel = canPickUp ? t('driver_pick_up_guest') : t('driver_complete_trip');
    const primaryIcon = canPickUp ? <LocateFixed size={16} strokeWidth={2.5} /> : <Navigation size={16} strokeWidth={2.5} />;
    const primaryLoading = canPickUp ? isPickingUp : isCompleting;

    return (
        <>
            <div className="animate-in fade-in duration-500 flex flex-col pb-[110px] px-3 pt-1.5 sm:pt-2">
                <div className="space-y-2 md:space-y-2.5">
                    {/* Map — rounded-[20px] premium card */}
                    <div className="max-h-[32vh] md:max-h-[38vh] overflow-hidden rounded-[20px] shadow-[0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
                        <DriverNavigationMap
                            driverLocation={driverLocation}
                            pickupLocation={pickupCoords}
                            destinationLocation={destCoords}
                            pickupName={ride.pickup}
                            destinationName={displayDestination(ride.destination, t)}
                            status={ride.status}
                        />
                    </div>

                    {/* Trip meta — room number prominently on top, guest + count below */}
                    <div className="rounded-[16px] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.04)] border border-black/5 px-3.5 py-2.5">
                        <div className="mb-2">
                            <div className="font-barlow text-[11px] font-semibold text-gray-400 uppercase tracking-[0.15em] mb-1">
                                {t('room')}
                            </div>
                            <div className="font-barlow font-bold text-[24px] md:text-[28px] text-[#0a0a0a] leading-tight tracking-[-0.02em] break-all">
                                {ride.roomNumber}
                            </div>
                        </div>
                        <div className="grid grid-cols-[1fr_auto] gap-x-4 pt-2 border-t border-gray-100">
                            <div className="min-w-0">
                                <div className="font-barlow text-[11px] font-semibold text-gray-400 uppercase tracking-[0.15em] mb-1">
                                    {t('rp_col_guest')}
                                </div>
                                <div className="font-barlow font-semibold text-[17px] text-[#0a0a0a] leading-snug line-clamp-2 tracking-tight">
                                    {ride.guestName?.trim() ? ride.guestName : '—'}
                                </div>
                            </div>
                            <div className="min-w-0 border-l border-gray-100 pl-4 text-right">
                                <div className="font-barlow text-[11px] font-semibold text-gray-400 uppercase tracking-[0.15em] mb-1">
                                    {t('number_of_guests')}
                                </div>
                                <div className="font-barlow font-bold text-[22px] md:text-[26px] text-[#0a0a0a] leading-none tracking-[-0.02em] tabular-nums">
                                    {Math.max(1, ride.guestCount ?? 1)}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Route — timeline style */}
                    <div className="rounded-[16px] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.04)] border border-black/5 p-2.5 flex items-start gap-2.5">
                        <div className="flex flex-col items-center gap-1 pt-1 flex-shrink-0">
                            <div className="w-2.5 h-2.5 rounded-full border-2 border-gray-300 bg-white" />
                            <div className="w-px h-5 bg-gradient-to-b from-gray-200 to-emerald-400" />
                            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-100" />
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                            <div>
                                <div className="font-barlow text-[11px] font-semibold text-gray-400 uppercase tracking-[0.15em] mb-1">
                                    {t('pickup_point')}
                                </div>
                                <div className="font-barlow font-semibold text-[18px] text-[#0a0a0a] leading-snug tracking-tight line-clamp-2">
                                    {ride.pickup}
                                </div>
                            </div>
                            <div>
                                <div className="font-barlow text-[11px] font-semibold text-emerald-600 uppercase tracking-[0.15em] mb-1">
                                    {t('destination')}
                                </div>
                                {editingDest ? (
                                    <div className="mt-1">
                                        <SearchableLocationInput
                                            value={ride.destination}
                                            onChange={(val) => {
                                                setEditingDest(false);
                                                if (val !== ride.destination) {
                                                    onUpdateDestination?.(ride.id, val);
                                                }
                                            }}
                                            locations={locations}
                                            placeholder={t('destination')}
                                            autoFocus
                                        />
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setEditingDest(true)}
                                        className="flex items-center gap-1.5 group text-left w-full min-w-0"
                                    >
                                        <span className="font-barlow font-bold text-[18px] text-emerald-800 leading-snug tracking-tight line-clamp-2">
                                            {displayDestination(ride.destination, t)}
                                        </span>
                                        {onUpdateDestination && ride.status !== BuggyStatus.COMPLETED && ride.status !== BuggyStatus.CANCELLED && (
                                            <Pencil size={14} className="text-gray-400 flex-shrink-0" aria-hidden />
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                        {vehicleAssignment?.vehicle_number && (
                            <div className="flex flex-col items-center justify-center gap-0.5 bg-[#0a0a0a] px-2 py-1.5 rounded-full flex-shrink-0 self-start">
                                <Truck size={12} className="text-white shrink-0" strokeWidth={2.25} />
                                <span className="font-barlow font-bold text-[10px] text-white tabular-nums leading-none text-center max-w-[3.5rem] truncate">
                                    {vehicleAssignment.vehicle_number}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Notes */}
                    {ride.notes?.trim() ? (
                        <div className="rounded-[16px] bg-amber-50 border border-amber-200/70 p-3">
                            <div className="font-barlow text-[11px] font-semibold text-amber-800 uppercase tracking-[0.15em] mb-1">
                                {t('rp_note_label')}
                            </div>
                            <div className="font-barlow text-[16px] text-amber-950 font-medium leading-relaxed whitespace-pre-wrap break-words tracking-tight">
                                {ride.notes.trim()}
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-[16px] border border-dashed border-gray-200 px-3 py-2 bg-white/50">
                            <div className="font-barlow text-[11px] font-semibold text-gray-400 uppercase tracking-[0.15em] mb-0.5">
                                {t('rp_note_label')}
                            </div>
                            <div className="font-barlow text-[13px] text-gray-500">{t('rp_no_notes')}</div>
                        </div>
                    )}
                </div>
            </div>

            {/* Fixed action footer — dark pill with circular arrow */}
            <div
                className="fixed left-0 right-0 z-40 px-3 pt-2 pb-1.5 bg-gradient-to-t from-[#fefce8] via-[#fefce8]/95 to-transparent pointer-events-none sm:px-4"
                style={{ bottom: 'calc(5.25rem + env(safe-area-inset-bottom, 0px))' }}
            >
                <button
                    onClick={handlePrimaryAction}
                    disabled={primaryLoading}
                    className={`pointer-events-auto w-full flex items-center justify-between gap-2 rounded-full pl-6 pr-1.5 py-1.5 font-barlow font-semibold text-[16px] text-white disabled:opacity-60 active:scale-[0.98] transition-transform min-h-[60px] touch-manipulation ${
                        canPickUp
                            ? 'bg-sky-600 hover:bg-sky-700 shadow-[0_12px_32px_rgba(0,0,0,0.25)]'
                            : 'bg-emerald-600 hover:bg-emerald-700 shadow-[0_12px_32px_rgba(5,150,105,0.35)]'
                    }`}
                >
                    <span className="flex items-center gap-2.5 pl-1 tracking-tight">
                        {primaryLoading ? <Loader2 size={18} className="animate-spin" /> : primaryIcon}
                        <span className="truncate">{primaryLabel}</span>
                    </span>
                    <span className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0 bg-white">
                        <ArrowUpRight
                            size={18}
                            className={canPickUp ? 'text-sky-600' : 'text-emerald-700'}
                            strokeWidth={2.5}
                        />
                    </span>
                </button>
            </div>
        </>
    );
});
