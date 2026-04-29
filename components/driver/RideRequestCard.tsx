import React from 'react';
import { Clock, Loader2, User, Users, ArrowUpRight } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { RideRequest } from '../../types';
import { displayDestination, formatWaitingTime, getWaitingTimeColor, getPriorityInfo } from './utils/rideUtils';

interface RideRequestCardProps {
    ride: RideRequest;
    currentTime: number;
    loadingAction: string | null;
    onAccept: (id: string) => void;
}

export const RideRequestCard: React.FC<RideRequestCardProps> = React.memo(({
    ride,
    currentTime,
    loadingAction,
    onAccept,
}) => {
    const { t } = useTranslation();
    const priorityInfo = getPriorityInfo(ride, currentTime);
    const isAccepting = loadingAction === ride.id;
    const isDisabled = loadingAction !== null;
    const elapsedMs = Math.max(0, currentTime - ride.timestamp);
    const isNew = elapsedMs < 60000;

    const handleAccept = () => {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try { navigator.vibrate(40); } catch { /* noop */ }
        }
        onAccept(ride.id);
    };

    return (
        <div className={`rounded-[16px] bg-white border border-black/5 shadow-[0_4px_16px_rgba(0,0,0,0.04)] mx-3 my-2 overflow-hidden relative ${isNew ? 'ring-1 ring-emerald-400/30' : ''}`}>
            {isNew && (
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />
            )}

            <div className="relative z-10 p-3.5 flex flex-col gap-2.5">
                {/* Header row: room number (Instrument Serif) + priority + wait time */}
                <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-col min-w-0">
                        <span className="font-barlow text-[10px] font-semibold text-gray-400 uppercase tracking-[0.15em]">
                            {t('room_number_label')}
                        </span>
                        <span className="font-barlow font-bold text-[26px] leading-[1] tracking-[-0.02em] text-[#0a0a0a] break-all">
                            {ride.roomNumber}
                        </span>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                        <div className={`px-2 py-0.5 rounded-full font-barlow text-[10px] font-bold uppercase tracking-wide ${priorityInfo.color} ${priorityInfo.textColor} ${priorityInfo.border ? `border ${priorityInfo.border}` : ''}`}>
                            {t(priorityInfo.labelKey)}
                        </div>
                        <div className={`flex items-center gap-1 font-barlow text-[12px] font-semibold tabular-nums ${getWaitingTimeColor(ride.timestamp, currentTime)}`}>
                            <Clock size={12} strokeWidth={2.25} />
                            <span>{formatWaitingTime(ride.timestamp, currentTime)}</span>
                        </div>
                    </div>
                </div>

                {/* Guest name */}
                <div className="flex items-start gap-2">
                    <User size={18} className="text-gray-400 shrink-0 mt-0.5" strokeWidth={2.25} />
                    <span className="font-barlow font-semibold text-[17px] text-[#0a0a0a] leading-snug break-words line-clamp-2 tracking-tight">
                        {ride.guestName}
                    </span>
                </div>

                {/* Route timeline — pickup/destination to */}
                <div className="flex gap-3">
                    <div className="flex flex-col items-center pt-2 flex-shrink-0">
                        <div className="w-2.5 h-2.5 rounded-full bg-gray-300 border-2 border-white ring-1 ring-gray-200" />
                        <div className="w-px flex-1 bg-gradient-to-b from-gray-200 to-emerald-400 my-1" />
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-100" />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col gap-2">
                        <span className="font-barlow font-semibold text-[16px] text-gray-800 leading-snug line-clamp-2 tracking-tight">
                            {ride.pickup}
                        </span>
                        <span className="font-barlow font-bold text-[16px] text-emerald-800 leading-snug line-clamp-2 tracking-tight">
                            {displayDestination(ride.destination, t)}
                        </span>
                    </div>
                </div>

                {/* Guest count + notes */}
                {(ride.guestCount ?? 1) > 0 && (
                    <div className="flex items-center gap-1.5 font-barlow text-[14px] text-gray-600">
                        <Users size={15} className="text-gray-400 shrink-0" strokeWidth={2.25} />
                        <span className="tabular-nums font-semibold">{ride.guestCount ?? 1}</span>
                        <span>{t('driver_pax')}</span>
                    </div>
                )}

                {ride.notes?.trim() ? (
                    <div className="rounded-[12px] bg-amber-50 border border-amber-200/70 px-3 py-2.5 flex gap-2 items-start">
                        <span className="font-barlow text-[11px] font-bold text-amber-800 uppercase tracking-[0.15em] shrink-0 pt-0.5 leading-snug">
                            {t('rp_note_label')}
                        </span>
                        <span className="font-barlow text-[15px] text-amber-950 font-medium leading-snug whitespace-pre-wrap break-words min-w-0 tracking-tight">
                            {ride.notes.trim()}
                        </span>
                    </div>
                ) : null}

                {/* Accept — premium dark pill with arrow */}
                <button
                    onClick={handleAccept}
                    disabled={isAccepting || isDisabled}
                    className={`w-full flex items-center justify-between gap-2 rounded-full pl-5 pr-1.5 py-1.5 font-barlow font-semibold text-[14px] disabled:cursor-not-allowed active:scale-[0.98] transition-transform min-h-[52px] touch-manipulation mt-1 ${
                        isDisabled && !isAccepting
                            ? 'bg-gray-100 text-gray-400'
                            : 'bg-[#0a0a0a] hover:bg-gray-900 text-white shadow-sm'
                    }`}
                >
                    <span className="flex items-center gap-2 tracking-tight">
                        {isAccepting ? <Loader2 size={16} className="animate-spin" /> : null}
                        {t('driver_accept')}
                    </span>
                    {!isAccepting && (
                        <span className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${isDisabled ? 'bg-gray-200' : 'bg-emerald-400'}`}>
                            <ArrowUpRight size={14} className={isDisabled ? 'text-gray-400' : 'text-[#0a0a0a]'} strokeWidth={2.5} />
                        </span>
                    )}
                </button>
            </div>
        </div>
    );
});
