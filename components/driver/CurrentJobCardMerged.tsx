import React, { useMemo, useState } from 'react';
import { Loader2, UserCheck, MapPinIcon, CheckCircle2, Pencil, ArrowUpRight } from 'lucide-react';
import SearchableLocationInput from './SearchableLocationInput';
import { useTranslation } from '../../contexts/LanguageContext';
import { RideRequest, BuggyStatus, Location } from '../../types';
import { DriverNavigationMap, type MapStop } from './DriverNavigationMap';
import { useDriverLocation } from '../../hooks/useDriverLocation';
import { resolveLocationCoordinates } from '../../services/locationService';
import { displayDestination } from './utils/rideUtils';
import { extractBaseRideDisplay } from './utils/mergeDisplay';

interface CurrentJobCardMergedProps {
    ride: RideRequest;
    allRides: RideRequest[];
    loadingAction: string | null;
    onPickUp: (rideId: string, baseRideId: string) => void;
    onDropOff: (rideId: string, baseRideId: string) => void;
    onUpdateDestination?: (rideId: string, destination: string) => void;
    locations: Location[];
}

interface RideItemProps {
    ride: RideRequest;
    displayRoom: string;
    displayName: string;
    displayCount: number;
    baseRideId: string;
    loadingAction: string | null;
    onPickUp: (rideId: string, baseRideId: string) => void;
    onDropOff: (rideId: string, baseRideId: string) => void;
    onUpdateDestination?: (rideId: string, destination: string) => void;
    locations: Location[];
    t: (key: string) => string;
}

const RideItem: React.FC<RideItemProps> = ({ ride, displayRoom, displayName, displayCount, baseRideId, loadingAction, onPickUp, onDropOff, onUpdateDestination, locations, t }) => {
    const [editingDest, setEditingDest] = useState(false);
    const status = ride.status;
    const isArriving = status === BuggyStatus.ARRIVING;
    const isOnTrip = status === BuggyStatus.ON_TRIP;
    const isCompleted = status === BuggyStatus.COMPLETED;

    const isLoadingPickup = loadingAction === `pickup-${ride.id}`;
    const isLoadingDropoff = loadingAction === `dropoff-${ride.id}`;
    const isLoading = isLoadingPickup || isLoadingDropoff;

    const guestCountText = displayCount === 1
        ? t('driver_guest_count_one')
        : t('driver_guest_count').replace('{count}', String(displayCount));

    return (
        <div className={`rounded-[16px] p-2.5 transition-all shadow-[0_4px_16px_rgba(0,0,0,0.04)] border ${
            isCompleted
                ? 'bg-emerald-50 border-emerald-200'
                : isOnTrip
                    ? 'bg-sky-50 border-sky-200'
                    : 'bg-white border-black/5'
        }`}>
            <div className="flex flex-col gap-2">
                <div className="min-w-0 w-full">
                    {/* Room + status + guest meta */}
                    <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
                        <div className="flex items-center gap-2 flex-shrink-0 min-w-0">
                            <span className="font-barlow font-bold text-[20px] leading-tight tracking-[-0.01em] text-[#0a0a0a] px-2.5 py-0.5 rounded-md bg-black/[0.04] border border-black/5">
                                {displayRoom}
                            </span>
                            {isOnTrip && (
                                <span className="font-barlow text-[11px] font-bold text-sky-700 bg-sky-100 px-2 py-0.5 rounded-full uppercase tracking-[0.15em]">
                                    {t('driver_on_trip_label')}
                                </span>
                            )}
                            {isCompleted && <CheckCircle2 size={20} className="text-emerald-500 flex-shrink-0" />}
                        </div>
                        <div className="font-barlow text-[14px] font-medium text-gray-700 text-right break-words leading-tight min-w-0 flex-1 pl-2 tracking-tight">
                            {displayName ? `${displayName} · ` : ''}{guestCountText}
                        </div>
                    </div>

                    {/* Route */}
                    {editingDest ? (
                        <div className="mt-0.5">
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
                        <div className="rounded-[12px] bg-black/[0.02] border border-black/5 px-3 py-2.5 space-y-2">
                            <div>
                                <p className="font-barlow text-[11px] font-semibold text-gray-400 uppercase tracking-[0.15em] mb-1">
                                    {t('pickup_point')}
                                </p>
                                <p className="font-barlow text-[17px] font-semibold text-[#0a0a0a] leading-snug tracking-tight break-words">
                                    {ride.pickup}
                                </p>
                            </div>
                            <div className="h-px bg-gray-200/80" aria-hidden />
                            <div>
                                <p className="font-barlow text-[11px] font-semibold text-emerald-600 uppercase tracking-[0.15em] mb-1">
                                    {t('destination')}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => !isCompleted && setEditingDest(true)}
                                    className="flex w-full items-start gap-1.5 text-left rounded-md p-0 transition-colors group min-w-0"
                                >
                                    <span className="min-w-0 flex-1 font-barlow text-[17px] font-bold text-emerald-800 leading-snug tracking-tight break-words">
                                        {displayDestination(ride.destination, t)}
                                    </span>
                                    {onUpdateDestination && !isCompleted && (
                                        <Pencil size={15} className="text-gray-400 flex-shrink-0 mt-0.5" aria-hidden />
                                    )}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Action row — premium pill with circular arrow */}
                <div className="w-full shrink-0">
                    {isArriving && (
                        <button
                            onClick={() => {
                                if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                                    try { navigator.vibrate(40); } catch { /* noop */ }
                                }
                                onPickUp(ride.id, baseRideId);
                            }}
                            disabled={isLoading}
                            type="button"
                            className="w-full flex items-center justify-between gap-2 rounded-full bg-sky-600 hover:bg-sky-700 pl-5 pr-1.5 py-1.5 font-barlow font-semibold text-[14px] text-white disabled:opacity-60 active:scale-[0.98] transition-transform min-h-[48px] touch-manipulation shadow-sm"
                        >
                            <span className="flex items-center gap-2 tracking-tight">
                                {isLoadingPickup ? <Loader2 size={16} className="animate-spin" /> : <UserCheck size={16} strokeWidth={2.5} />}
                                {t('driver_pickup_label')}
                            </span>
                            <span className="w-9 h-9 rounded-full bg-white flex items-center justify-center flex-shrink-0">
                                <ArrowUpRight size={14} className="text-sky-600" strokeWidth={2.5} />
                            </span>
                        </button>
                    )}

                    {isOnTrip && (
                        <button
                            onClick={() => {
                                if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                                    try { navigator.vibrate([50, 30, 50]); } catch { /* noop */ }
                                }
                                onDropOff(ride.id, baseRideId);
                            }}
                            disabled={isLoading}
                            type="button"
                            className="w-full flex items-center justify-between gap-2 rounded-full bg-[#0a0a0a] hover:bg-gray-900 pl-5 pr-1.5 py-1.5 font-barlow font-semibold text-[14px] text-white disabled:opacity-60 active:scale-[0.98] transition-transform min-h-[48px] touch-manipulation shadow-sm"
                        >
                            <span className="flex items-center gap-2 tracking-tight">
                                {isLoadingDropoff ? <Loader2 size={16} className="animate-spin" /> : <MapPinIcon size={16} strokeWidth={2.5} />}
                                {t('driver_dropoff_label')}
                            </span>
                            <span className="w-9 h-9 rounded-full bg-emerald-400 flex items-center justify-center flex-shrink-0">
                                <ArrowUpRight size={14} className="text-[#0a0a0a]" strokeWidth={2.5} />
                            </span>
                        </button>
                    )}

                    {isCompleted && (
                        <div className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-emerald-100 border border-emerald-200 min-h-[48px]">
                            <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                            <span className="font-barlow text-[13px] font-semibold text-emerald-800 tracking-tight">
                                {t('driver_ride_completed')}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export const CurrentJobCardMerged: React.FC<CurrentJobCardMergedProps> = React.memo(({
    ride,
    allRides,
    loadingAction,
    onPickUp,
    onDropOff,
    onUpdateDestination,
    locations,
}) => {
    const { t } = useTranslation();

    const satelliteRides = useMemo(
        () => allRides.filter(r => r.mergedIntoId === ride.id),
        [allRides, ride.id]
    );

    const groupRides = useMemo(() => [ride, ...satelliteRides], [ride, satelliteRides]);

    const baseDisplay = useMemo(() => extractBaseRideDisplay(ride, satelliteRides), [ride, satelliteRides]);
    const displayDataMap = useMemo(() => {
        const map = new Map<string, { roomNumber: string; guestName: string; guestCount: number }>();
        map.set(ride.id, baseDisplay);
        for (const s of satelliteRides) {
            map.set(s.id, { roomNumber: s.roomNumber, guestName: s.guestName || '', guestCount: s.guestCount ?? 1 });
        }
        return map;
    }, [ride.id, baseDisplay, satelliteRides]);

    const driverLocation = useDriverLocation(ride);

    const mapStops = useMemo((): MapStop[] => {
        const stops: MapStop[] = [];
        for (const r of groupRides) {
            const disp = displayDataMap.get(r.id);
            const displayRoom = disp?.roomNumber ?? r.roomNumber;
            const pickupCoords = resolveLocationCoordinates(r.pickup, locations);
            if (pickupCoords) {
                stops.push({
                    lat: pickupCoords.lat,
                    lng: pickupCoords.lng,
                    label: `⬆ #${displayRoom} · ${r.pickup}`,
                    type: 'PICKUP',
                    status: r.status === BuggyStatus.ARRIVING ? 'current' : 'done',
                });
            }
            const destCoords = resolveLocationCoordinates(r.destination, locations);
            if (
                destCoords &&
                (r.status === BuggyStatus.ON_TRIP || r.status === BuggyStatus.COMPLETED)
            ) {
                stops.push({
                    lat: destCoords.lat,
                    lng: destCoords.lng,
                    label: `⬇ #${displayRoom} · ${displayDestination(r.destination, t)}`,
                    type: 'DROPOFF',
                    status: r.status === BuggyStatus.COMPLETED ? 'done' : 'current',
                });
            }
        }
        return stops;
    }, [groupRides, locations, displayDataMap, t]);

    const currentTarget = useMemo(() => {
        const arriving = groupRides.find(r => r.status === BuggyStatus.ARRIVING);
        if (arriving) return { name: arriving.pickup, coords: resolveLocationCoordinates(arriving.pickup, locations) };
        const onTrip = groupRides.find(r => r.status === BuggyStatus.ON_TRIP);
        if (onTrip) {
            return {
                name: displayDestination(onTrip.destination, t),
                coords: resolveLocationCoordinates(onTrip.destination, locations),
            };
        }
        return null;
    }, [groupRides, locations, t]);

    const isPickingUp = groupRides.some(r => r.status === BuggyStatus.ARRIVING);

    return (
        <div className="animate-in fade-in duration-500 flex flex-col gap-2 px-3 pt-1.5 pb-[110px] sm:pt-2">
            {/* Map first — visual anchor */}
            <div className="overflow-hidden rounded-[20px] shadow-[0_8px_24px_rgba(0,0,0,0.08)] ring-1 ring-black/5">
                <DriverNavigationMap
                    driverLocation={driverLocation}
                    pickupLocation={currentTarget?.coords ?? null}
                    pickupName={currentTarget?.name ?? ''}
                    status={isPickingUp ? 'ASSIGNED' : 'ON_TRIP'}
                    stops={mapStops}
                />
            </div>

            {/* Ride cards */}
            <div className="space-y-1.5">
                {groupRides.map(r => {
                    const disp = displayDataMap.get(r.id) ?? { roomNumber: r.roomNumber, guestName: r.guestName || '', guestCount: r.guestCount ?? 1 };
                    return (
                        <RideItem
                            key={r.id}
                            ride={r}
                            displayRoom={disp.roomNumber}
                            displayName={disp.guestName}
                            displayCount={disp.guestCount}
                            baseRideId={ride.id}
                            loadingAction={loadingAction}
                            onPickUp={onPickUp}
                            onDropOff={onDropOff}
                            onUpdateDestination={onUpdateDestination}
                            locations={locations}
                            t={t}
                        />
                    );
                })}
            </div>
        </div>
    );
});
