import React, { useMemo } from 'react';
import { GitMerge, Navigation, Star, Truck, Timer } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { RideRequest } from '../../types';
import type { DriverVehicleAssignment } from './VehicleSelector';
import { displayDestination } from './utils/rideUtils';
import { getMergeMemberDisplay } from './utils/mergeDisplay';

interface HistoryRideCardProps {
    ride: RideRequest;
    vehicleAssignment?: DriverVehicleAssignment | null;
    mergeGroupRides?: RideRequest[];
}

const localeForLanguage = (lang: string): string => {
    switch (lang) {
        case 'vi': return 'vi-VN';
        case 'ko': return 'ko-KR';
        case 'ja': return 'ja-JP';
        case 'zh': return 'zh-CN';
        case 'fr': return 'fr-FR';
        case 'ru': return 'ru-RU';
        default: return 'en-US';
    }
};

function formatHistoryClock(ts: number, locale: string): string {
    return new Date(ts).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

function formatHistoryDateLine(ts: number, locale: string): string {
    return new Date(ts).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function buildGuestTimeSegments(
    g: RideRequest,
    t: (key: string) => string,
): { key: string; label: string; ts: number }[] {
    const segs: { key: string; label: string; ts: number }[] = [
        { key: 'req', label: t('driver_history_tl_req'), ts: g.timestamp },
    ];
    if (g.pickedUpAt != null) segs.push({ key: 'pick', label: t('driver_history_tl_pick'), ts: g.pickedUpAt });
    if (g.completedAt != null) segs.push({ key: 'drop', label: t('driver_history_tl_drop'), ts: g.completedAt });
    return segs;
}

function mergedTripDurationMinutes(group: RideRequest[]): number | null {
    const pickups = group.map(r => r.pickedUpAt).filter((x): x is number => x != null);
    const drops = group.map(r => r.completedAt).filter((x): x is number => x != null);
    if (pickups.length === 0 || drops.length === 0) return null;
    const span = Math.max(...drops) - Math.min(...pickups);
    const m = Math.round(span / 60000);
    return m > 0 ? m : null;
}

export const HistoryRideCard: React.FC<HistoryRideCardProps> = React.memo(
    ({ ride, vehicleAssignment, mergeGroupRides }) => {
        const { t, language } = useTranslation();
        const dateLocale = localeForLanguage(language);
        const vehicleNumber = ride.vehicleNumber || vehicleAssignment?.vehicle_number;

        const showPerGuestTimes = Boolean(mergeGroupRides && mergeGroupRides.length > 1);
        const isMergedTrip = Boolean(ride.isMerged);

        const satellites = useMemo(
            () => (mergeGroupRides ?? []).filter(r => r.mergedIntoId === ride.id),
            [mergeGroupRides, ride.id],
        );

        const tripDuration = useMemo(() => {
            if (showPerGuestTimes && mergeGroupRides) {
                return mergedTripDurationMinutes(mergeGroupRides);
            }
            return ride.pickedUpAt && ride.completedAt
                ? Math.round((ride.completedAt - ride.pickedUpAt) / 60000)
                : null;
        }, [showPerGuestTimes, mergeGroupRides, ride.pickedUpAt, ride.completedAt]);

        const singleGuestSegments = useMemo(() => buildGuestTimeSegments(ride, t), [ride, t]);

        const dateForHeader = showPerGuestTimes && mergeGroupRides?.length
            ? Math.min(...mergeGroupRides.map(g => g.timestamp))
            : ride.timestamp;

        return (
            <article className={`w-full max-w-full min-w-0 rounded-[16px] border border-black/5 bg-white shadow-[0_4px_16px_rgba(0,0,0,0.04)] p-3.5 ${isMergedTrip ? 'border-l-[3px] border-l-emerald-500' : ''}`}>
                {isMergedTrip && (
                    <div className="mb-2.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0a0a0a] px-2.5 py-0.5 font-barlow text-[10px] font-semibold text-white uppercase tracking-[0.15em]">
                            <GitMerge size={10} strokeWidth={2.5} />
                            {t('driver_history_merge_badge')}
                        </span>
                        {showPerGuestTimes && (
                            <span className="font-barlow text-[11px] text-gray-500">
                                {t('driver_history_merge_guest_times')}
                            </span>
                        )}
                    </div>
                )}

                {/* Title row: Instrument Serif room number + meta chips */}
                <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                        <div className="font-barlow text-[10px] font-semibold text-gray-400 uppercase tracking-[0.15em]">
                            {t('room')}
                        </div>
                        <h3 className="font-barlow font-bold text-[22px] leading-tight tracking-[-0.02em] text-[#0a0a0a] break-all">
                            {ride.roomNumber}
                        </h3>
                        <p className="font-barlow text-[13px] font-semibold text-gray-900 leading-snug mt-1 line-clamp-2 tracking-tight">
                            {ride.guestName}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0 max-w-[55%]">
                        {ride.rating != null && (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-2 py-1 font-barlow text-[11px] font-bold text-amber-800 border border-amber-200">
                                {ride.rating}
                                <Star size={11} className="text-amber-500 fill-amber-500" />
                            </span>
                        )}
                        {vehicleNumber && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-gray-50 px-2 py-1 font-barlow text-[11px] font-semibold text-gray-700 border border-gray-200 max-w-[7rem]">
                                <Truck size={11} className="text-[#0a0a0a] shrink-0" strokeWidth={2.25} />
                                <span className="truncate">{vehicleNumber}</span>
                            </span>
                        )}
                        {tripDuration !== null && tripDuration > 0 && (
                            <span className="inline-flex items-center gap-1 font-barlow text-[11px] font-medium text-gray-500 whitespace-nowrap">
                                <Timer size={11} className="text-emerald-500 shrink-0" strokeWidth={2.25} />
                                <span className="tabular-nums">{tripDuration} {t('driver_minutes')}</span>
                            </span>
                        )}
                    </div>
                </div>

                {/* Route timeline */}
                <div className="mt-2.5 flex gap-2.5">
                    <div className="flex flex-col items-center pt-1 flex-shrink-0">
                        <div className="w-2 h-2 rounded-full bg-gray-300" />
                        <div className="w-px flex-1 bg-gradient-to-b from-gray-200 to-emerald-400 my-1" />
                        <Navigation size={12} className="text-emerald-500" strokeWidth={2.25} />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                        <span className="font-barlow text-[13px] text-gray-600 leading-snug line-clamp-1 tracking-tight">
                            {ride.pickup}
                        </span>
                        <span className="font-barlow text-[13px] font-semibold text-emerald-900 leading-snug line-clamp-1 tracking-tight">
                            {displayDestination(ride.destination, t)}
                        </span>
                    </div>
                </div>

                {/* Timelines */}
                {showPerGuestTimes && mergeGroupRides ? (
                    <div className="mt-3 border-t border-gray-100 pt-2.5 space-y-2">
                        <p className="font-barlow text-[11px] font-medium text-gray-500 tabular-nums leading-snug">
                            {formatHistoryDateLine(dateForHeader, dateLocale)}
                        </p>
                        {mergeGroupRides.map(g => {
                            const segs = buildGuestTimeSegments(g, t);
                            const { roomNumber: displayRoom, guestName: displayName } = getMergeMemberDisplay(g, ride, satellites);
                            return (
                                <div key={g.id} className="rounded-[12px] border border-gray-100 bg-gray-50/80 px-3 py-2">
                                    <div className="mb-1.5 flex flex-col gap-0.5 min-w-0 sm:flex-row sm:items-baseline sm:gap-2">
                                        <span className="font-barlow font-bold text-[14px] leading-none text-[#0a0a0a] shrink-0 tracking-tight">
                                            {displayRoom}
                                        </span>
                                        <span className="font-barlow text-[13px] font-medium text-gray-800 min-w-0 leading-snug break-words tracking-tight">
                                            {displayName}
                                        </span>
                                    </div>
                                    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-barlow text-[12px] text-gray-800 leading-snug">
                                        {segs.map((seg, i) => (
                                            <React.Fragment key={seg.key}>
                                                {i > 0 && <span className="text-gray-300 select-none" aria-hidden>·</span>}
                                                <span className="text-gray-500">{seg.label}</span>
                                                <span className="font-semibold tabular-nums text-[#0a0a0a]">
                                                    {formatHistoryClock(seg.ts, dateLocale)}
                                                </span>
                                            </React.Fragment>
                                        ))}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="mt-3 border-t border-gray-100 pt-2.5">
                        <p className="font-barlow text-[11px] font-medium text-gray-500 tabular-nums leading-snug mb-1">
                            {formatHistoryDateLine(ride.timestamp, dateLocale)}
                        </p>
                        <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 font-barlow text-[12px] text-gray-800 leading-snug">
                            {singleGuestSegments.map((seg, i) => (
                                <React.Fragment key={seg.key}>
                                    {i > 0 && <span className="text-gray-300 select-none" aria-hidden>·</span>}
                                    <span className="text-gray-500">{seg.label}</span>
                                    <span className="font-semibold tabular-nums text-[#0a0a0a]">
                                        {formatHistoryClock(seg.ts, dateLocale)}
                                    </span>
                                </React.Fragment>
                            ))}
                        </p>
                    </div>
                )}
            </article>
        );
    },
);
