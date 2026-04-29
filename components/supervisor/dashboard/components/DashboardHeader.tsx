import React, { useState, useEffect } from 'react';
import { Clock, CalendarRange } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { DriverPeriod, DashboardTimeMode } from '../types';

interface Props {
    timeMode: DashboardTimeMode;
    presetPeriod: DriverPeriod;
    customFrom: string;
    customTo: string;
    onCustomFromChange: (v: string) => void;
    onCustomToChange: (v: string) => void;
    onSelectPreset: (p: DriverPeriod) => void;
    onApplyCustom: () => void;
}

const DashboardHeader: React.FC<Props> = ({
    timeMode,
    presetPeriod,
    customFrom,
    customTo,
    onCustomFromChange,
    onCustomToChange,
    onSelectPreset,
    onApplyCustom,
}) => {
    const { t } = useTranslation();
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const periodLabels: Record<DriverPeriod, string> = {
        day: t('sv_day'),
        week: t('sv_week'),
        month: t('sv_month'),
    };

    return (
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col gap-2 min-w-0 flex-1">
                <h1 className="text-lg font-bold text-gray-900">{t('sv_ops_center')}</h1>

                <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        {t('sv_time_range')}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                        <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200/80 flex-wrap">
                            {(['day', 'week', 'month'] as const).map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    onClick={() => onSelectPreset(p)}
                                    className={`px-3.5 py-2 text-sm font-semibold rounded-md transition-all duration-200 ease-in-out min-h-[40px] touch-manipulation ${
                                        timeMode === 'preset' && presetPeriod === p
                                            ? 'bg-white text-[#378ADD] shadow-sm'
                                            : 'text-gray-500 hover:text-gray-700'
                                    }`}
                                >
                                    {periodLabels[p]}
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={onApplyCustom}
                                className={`px-3.5 py-2 text-sm font-semibold rounded-md transition-all duration-200 ease-in-out inline-flex items-center gap-1.5 min-h-[40px] touch-manipulation ${
                                    timeMode === 'custom'
                                        ? 'bg-white text-[#378ADD] shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700'
                                }`}
                            >
                                <CalendarRange size={16} className="shrink-0 opacity-80" />
                                {t('sv_custom_dates')}
                            </button>
                        </div>
                    </div>

                    {timeMode === 'custom' && (
                        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-end rounded-md border border-dashed border-gray-200 bg-gray-50/50 p-2 animate-in fade-in duration-200">
                            <div className="flex flex-col sm:flex-row gap-2 flex-1 min-w-0">
                                <label className="flex flex-col gap-1 min-w-0 flex-1">
                                    <span className="text-[10px] font-semibold text-gray-500 uppercase">{t('sv_date_from')}</span>
                                    <input
                                        type="date"
                                        value={customFrom}
                                        onChange={(e) => onCustomFromChange(e.target.value)}
                                        className="w-full min-h-10 px-2.5 py-1.5 text-sm rounded-md border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#378ADD]/30 focus:border-[#378ADD]"
                                    />
                                </label>
                                <label className="flex flex-col gap-1 min-w-0 flex-1">
                                    <span className="text-[10px] font-semibold text-gray-500 uppercase">{t('sv_date_to')}</span>
                                    <input
                                        type="date"
                                        value={customTo}
                                        onChange={(e) => onCustomToChange(e.target.value)}
                                        className="w-full min-h-10 px-2.5 py-1.5 text-sm rounded-md border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#378ADD]/30 focus:border-[#378ADD]"
                                    />
                                </label>
                            </div>
                            <button
                                type="button"
                                onClick={onApplyCustom}
                                className="shrink-0 w-full sm:w-auto min-h-10 px-4 py-1.5 rounded-md text-sm font-semibold text-white bg-[#378ADD] hover:bg-[#2d7bc7] transition-colors duration-200"
                            >
                                {t('sv_apply_range')}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs text-gray-500 shrink-0 lg:pt-0.5">
                <Clock size={14} className="text-gray-400" />
                <span className="font-mono tabular-nums">{currentTime.toLocaleTimeString([], { hour12: false })}</span>
                <span className="text-gray-400">{currentTime.toLocaleDateString()}</span>
            </div>
        </div>
    );
};

export default DashboardHeader;
