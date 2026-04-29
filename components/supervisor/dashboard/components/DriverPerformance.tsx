import React, { useMemo, useState } from 'react';
import { Award, ChevronRight, Clock, Route, Star, Zap } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { DriverStat } from '../types';

type DriverSortMode = 'most_trips' | 'fastest' | 'best_rated';

interface Props {
    driverStats: DriverStat[];
    onDriverClick: (driver: DriverStat) => void;
}

const msToMinRounded = (ms: number) => (ms > 0 ? Math.max(1, Math.round(ms / 60000)) : null);

const DriverPerformance: React.FC<Props> = ({ driverStats, onDriverClick }) => {
    const { t } = useTranslation();
    const [sortMode, setSortMode] = useState<DriverSortMode>('most_trips');

    const sorted = useMemo(() => {
        const arr = [...driverStats];
        switch (sortMode) {
            case 'fastest':
                arr.sort((a, b) => {
                    const aTime = (a.avg_response_time ?? Infinity);
                    const bTime = (b.avg_response_time ?? Infinity);
                    if (aTime !== bTime) return aTime - bTime;
                    return (b.total_rides ?? 0) - (a.total_rides ?? 0);
                });
                break;
            case 'best_rated':
                arr.sort((a, b) => {
                    const aRate = a.avg_rating ?? 0;
                    const bRate = b.avg_rating ?? 0;
                    if (bRate !== aRate) return bRate - aRate;
                    return (b.total_rides ?? 0) - (a.total_rides ?? 0);
                });
                break;
            default: // most_trips — already default sort from hook
                break;
        }
        return arr.slice(0, 12);
    }, [driverStats, sortMode]);

    const maxTrips = useMemo(
        () => Math.max(1, ...sorted.map((d) => d.total_rides ?? 0)),
        [sorted],
    );

    const renderTimes = (d: DriverStat) => {
        const resp = msToMinRounded(d.avg_response_time ?? 0);
        const trip = msToMinRounded(d.avg_trip_time ?? 0);
        if (resp == null && trip == null) return <span>{t('sv_driver_times_na')}</span>;
        return (
            <span className="flex items-center gap-2">
                {resp != null && (
                    <span className="inline-flex items-center gap-1" title={t('sv_driver_response_hint')}>
                        <Clock size={12} className="text-amber-500" />
                        <span>{resp} {t('sv_min_short')}</span>
                    </span>
                )}
                {trip != null && (
                    <span className="inline-flex items-center gap-1" title={t('sv_driver_trip_hint')}>
                        <Route size={12} className="text-blue-500" />
                        <span>{trip} {t('sv_min_short')}</span>
                    </span>
                )}
            </span>
        );
    };

    const sortOptions: { key: DriverSortMode; label: string; icon: React.ElementType }[] = [
        { key: 'most_trips', label: t('sv_sort_most_trips'), icon: Award },
        { key: 'fastest', label: t('sv_sort_fastest'), icon: Zap },
        { key: 'best_rated', label: t('sv_sort_best_rated'), icon: Star },
    ];

    const sortHints: Record<DriverSortMode, string> = {
        most_trips: t('sv_sort_hint_trips'),
        fastest: t('sv_sort_hint_fastest'),
        best_rated: t('sv_sort_hint_rated'),
    };

    return (
        <div className="bg-white p-3 rounded-lg border border-black/5 shadow-sm flex flex-col min-h-0">
            <div className="mb-2.5 shrink-0">
                <h3 className="text-sm font-bold text-gray-900">{t('sv_top_drivers')}</h3>
                <div className="flex flex-wrap gap-1 mt-1.5">
                    {sortOptions.map(({ key, label, icon: Icon }) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => setSortMode(key)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-full border transition-all duration-200 min-h-[32px] touch-manipulation ${
                                sortMode === key
                                    ? 'bg-[#378ADD]/10 text-[#378ADD] border-[#378ADD]/30'
                                    : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300'
                            }`}
                        >
                            <Icon size={10} />
                            {label}
                        </button>
                    ))}
                </div>
                <p className="text-xs text-gray-400 mt-1 leading-snug">{sortHints[sortMode]}</p>
            </div>

            {sorted.length === 0 ? (
                <p className="text-xs text-gray-400 py-3 text-center">{t('sv_no_data')}</p>
            ) : (
                <div className="space-y-1.5 max-h-[min(420px,55vh)] overflow-y-auto pr-0.5 -mr-0.5 custom-scrollbar overscroll-contain">
                    {sorted.map((driver, i) => {
                        const rides = driver.total_rides ?? 0;
                        const barPct = maxTrips > 0 ? (rides / maxTrips) * 100 : 0;
                        const isTop = i === 0 && rides > 0;
                        const resp = msToMinRounded(driver.avg_response_time ?? 0);
                        const isFastest = sortMode === 'fastest' && i === 0 && resp != null;
                        return (
                            <button
                                key={driver.driver_id}
                                type="button"
                                onClick={() => onDriverClick(driver)}
                                className="w-full text-left rounded-lg border border-transparent hover:border-[#378ADD]/25 hover:bg-blue-50/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#378ADD]/35 transition-all duration-200 px-3 py-3 group touch-manipulation min-h-[56px]"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-800">
                                            {isTop && sortMode === 'most_trips' && <Award size={14} className="text-yellow-500 shrink-0" />}
                                            {isFastest && <Zap size={14} className="text-emerald-500 shrink-0" />}
                                            {i === 0 && sortMode === 'best_rated' && <Star size={14} className="text-yellow-500 shrink-0" />}
                                            <span className="truncate">{driver.driver_name}</span>
                                        </div>
                                        <div className="text-xs text-gray-700 mt-1 flex items-center gap-2.5">
                                            <span>
                                                <span className="font-bold tabular-nums text-gray-900">{rides}</span>
                                                <span className="font-normal text-gray-600"> {t('sv_rides')}</span>
                                            </span>
                                            {(driver.avg_rating ?? 0) > 0 && (
                                                <span className="inline-flex items-center gap-0.5 text-yellow-600">
                                                    <Star size={11} className="fill-yellow-400" />
                                                    <span className="tabular-nums">{(driver.avg_rating ?? 0).toFixed(1)}</span>
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-xs text-gray-500 mt-0.5 leading-snug">{renderTimes(driver)}</div>
                                    </div>
                                    <ChevronRight
                                        size={18}
                                        className="text-gray-300 group-hover:text-[#378ADD] transition-colors shrink-0 mt-0.5"
                                        aria-hidden
                                    />
                                </div>
                                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden mt-2">
                                    <div
                                        className={`h-full rounded-full ${isTop && sortMode === 'most_trips' ? 'bg-[#378ADD]' : isFastest ? 'bg-emerald-500' : 'bg-emerald-500/90'}`}
                                        style={{ width: `${barPct}%` }}
                                    />
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default DriverPerformance;
