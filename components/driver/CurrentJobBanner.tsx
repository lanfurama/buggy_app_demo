import React from 'react';
import { Clock } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { BuggyStatus } from '../../types';
import { formatWaitingTime, getWaitingTime } from './utils/rideUtils';

interface CurrentJobBannerProps {
    ride: {
        id: string;
        timestamp: number;
        status: BuggyStatus;
    };
    currentTime: number;
}

export const CurrentJobBanner: React.FC<CurrentJobBannerProps> = React.memo(({ ride, currentTime }) => {
    const { t } = useTranslation();
    const waitingMinutes = getWaitingTime(ride.timestamp, currentTime);

    const statusLabel =
        ride.status === BuggyStatus.ON_TRIP ? t('ON_TRIP') :
        ride.status === BuggyStatus.ARRIVING ? t('ARRIVING') :
        t('ASSIGNED');

    return (
        <div className="mx-3 mt-1.5 rounded-full bg-[#0a0a0a] text-white px-3 py-1.5 flex items-center justify-between gap-2 shadow-[0_4px_16px_rgba(0,0,0,0.12)] sm:mx-4">
            <div className="flex items-center gap-2 min-w-0">
                <span className="font-barlow font-semibold text-[11px] uppercase tracking-[0.15em] whitespace-nowrap text-white/90">
                    {t('driver_current_job')}
                </span>
                <div className={`font-barlow flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[11px] flex-shrink-0 ${
                    waitingMinutes >= 10
                        ? 'bg-red-500 text-white'
                        : waitingMinutes >= 5
                            ? 'bg-amber-500 text-white'
                            : 'bg-white/15 text-white'
                }`}>
                    <Clock size={11} strokeWidth={2.5} />
                    <span className="tabular-nums">{formatWaitingTime(ride.timestamp, currentTime)}</span>
                </div>
            </div>
            <span className="font-barlow bg-emerald-400 text-[#0a0a0a] px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-[0.15em] flex-shrink-0">
                {statusLabel}
            </span>
        </div>
    );
});
