import React from 'react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { DashboardStats } from '../types';

interface Props {
    stats: DashboardStats;
}

/**
 * Compact summary row — labels + numbers only (no mock revenue, no duplicate all-time buggy).
 */
const DashboardInsights: React.FC<Props> = ({ stats }) => {
    const { t } = useTranslation();
    const { totalOpenWorkload, buggyCompletedInPeriod, buggyCancelledInPeriod, servicesCompletedInPeriod } = stats;

    const rows = [
        { label: t('sv_sum_pending'), value: totalOpenWorkload },
        { label: t('sv_sum_buggy_done'), value: buggyCompletedInPeriod },
        { label: t('sv_sum_services_done'), value: servicesCompletedInPeriod },
        { label: t('sv_sum_cancelled'), value: buggyCancelledInPeriod },
    ];

    return (
        <div className="bg-white rounded-lg border border-black/5 shadow-sm px-3.5 py-3">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2.5">{t('sv_insights_simple_title')}</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2.5">
                {rows.map((row) => (
                    <div
                        key={row.label}
                        className="flex items-center justify-between gap-2 min-w-0 border-b border-gray-100 pb-2.5 last:border-0 last:pb-0 sm:border-0 sm:pb-0"
                    >
                        <span className="text-sm text-gray-600 truncate">{row.label}</span>
                        <span className="text-base font-bold text-gray-900 tabular-nums shrink-0">{row.value}</span>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default DashboardInsights;
