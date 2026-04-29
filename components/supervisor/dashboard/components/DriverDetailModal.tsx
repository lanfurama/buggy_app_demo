import React, { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, Award, Clock, Route, Star, Hash, TrendingUp } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { DriverStat } from '../types';

interface Props {
    driver: DriverStat | null;
    rangeCaption: string;
    onClose: () => void;
}

const msToMin = (ms: number) => (ms > 0 ? Math.max(1, Math.round(ms / 60000)) : null);

const DriverDetailModal: React.FC<Props> = ({ driver, rangeCaption, onClose }) => {
    const { t } = useTranslation();

    const onKeyDown = useCallback(
        (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        },
        [onClose],
    );

    useEffect(() => {
        if (!driver) return;
        document.addEventListener('keydown', onKeyDown);
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = prev;
        };
    }, [driver, onKeyDown]);

    if (!driver) return null;
    if (typeof document === 'undefined') return null;

    const respMin = msToMin(driver.avg_response_time ?? 0);
    const tripMin = msToMin(driver.avg_trip_time ?? 0);
    const score = driver.performance_score ?? 0;
    const scoreColor = score >= 80 ? 'text-emerald-600' : score >= 50 ? 'text-amber-600' : 'text-red-600';
    const scoreLabel = score >= 80 ? t('sv_score_excellent') : score >= 50 ? t('sv_score_good') : t('sv_score_needs_improvement');

    const tiles = [
        {
            icon: Route,
            label: t('sv_modal_trips'),
            value: driver.total_rides ?? 0,
            hint: t('sv_modal_in_range'),
        },
        {
            icon: Star,
            label: t('sv_modal_avg_rating'),
            value: (driver.avg_rating ?? 0).toFixed(2),
            hint:
                (driver.rating_count ?? 0) > 0
                    ? t('sv_modal_rating_count').replace(/\{\{n\}\}/g, String(driver.rating_count))
                    : t('sv_modal_no_ratings'),
        },
        {
            icon: Clock,
            label: t('sv_modal_avg_response'),
            value: respMin != null ? `${respMin} ${t('sv_min_short')}` : '—',
            hint: t('sv_modal_search_to_assign'),
        },
        {
            icon: TrendingUp,
            label: t('sv_modal_avg_trip'),
            value: tripMin != null ? `${tripMin} ${t('sv_min_short')}` : '—',
            hint: t('sv_modal_pickup_to_drop'),
        },
    ];

    const content = (
        <div
            className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-3"
            role="dialog"
            aria-modal="true"
            aria-labelledby="driver-modal-title"
        >
            <button
                type="button"
                className="absolute inset-0 bg-black/45 backdrop-blur-[1px] transition-opacity"
                aria-label={t('sv_close')}
                onClick={onClose}
            />
            <div
                className="relative w-full sm:max-w-md max-h-[min(92dvh,640px)] sm:max-h-[85vh] flex flex-col bg-white rounded-t-lg sm:rounded-lg shadow-sm border border-black/5 transition-all duration-200 ease-in-out"
            >
                <div className="shrink-0 flex items-start justify-between gap-2 px-3 pt-3 pb-2 border-b border-black/5">
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-yellow-500 mb-0.5">
                            <Award size={18} strokeWidth={2} aria-hidden />
                            <span className="text-[10px] font-bold uppercase tracking-wide text-gray-400">
                                {t('sv_top_drivers')}
                            </span>
                        </div>
                        <h2 id="driver-modal-title" className="text-lg font-bold text-gray-900 truncate">
                            {driver.driver_name}
                        </h2>
                        <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                            <Hash size={12} className="shrink-0 opacity-60" />
                            <span className="font-mono tabular-nums">{driver.driver_id}</span>
                        </p>
                        <p className="text-[11px] text-[#378ADD] font-medium mt-2">{rangeCaption}</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="shrink-0 p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation"
                        aria-label={t('sv_close')}
                    >
                        <X size={20} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3 space-y-3 custom-scrollbar">
                    <div className="rounded-lg bg-gradient-to-br from-[#378ADD]/10 to-blue-50/80 px-3 py-2 border border-[#378ADD]/15">
                        <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{t('sv_modal_score')}</div>
                        <div className="flex items-baseline gap-2 mt-0.5">
                            <span className="text-2xl font-bold text-[#378ADD] tabular-nums">
                                {score.toFixed(1)}
                            </span>
                            <span className="text-xs text-gray-400">/ 100</span>
                            <span className={`text-xs font-semibold ${scoreColor}`}>{scoreLabel}</span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {tiles.map((row) => (
                            <div
                                key={row.label}
                                className="rounded-md border border-black/5 p-2 flex gap-2 min-w-0"
                            >
                                <div className="shrink-0 p-1.5 rounded-md bg-gray-100 text-gray-600">
                                    <row.icon size={18} strokeWidth={2} />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-xs font-medium text-gray-500">{row.label}</div>
                                    <div className="text-lg font-bold text-gray-900 tabular-nums truncate">{row.value}</div>
                                    <div className="text-[11px] text-gray-400 mt-0.5 leading-snug">{row.hint}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="shrink-0 px-3 py-2 border-t border-black/5 sm:rounded-b-lg bg-gray-50/80">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full py-2 rounded-md text-sm font-semibold text-white bg-[#378ADD] hover:bg-[#2d7bc7] transition-colors duration-200"
                    >
                        {t('sv_close')}
                    </button>
                </div>
            </div>
        </div>
    );

    return createPortal(content, document.body);
};

export default DriverDetailModal;
