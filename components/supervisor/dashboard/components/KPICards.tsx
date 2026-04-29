import React from 'react';
import { Users, Car, CheckCircle, AlertTriangle } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { DashboardStats, DashboardRangeMeta } from '../types';
import { formatYmdRange } from '../utils/formatDashboardRange';

interface Props {
    stats: DashboardStats;
    rangeMeta: DashboardRangeMeta;
}

const KPICards: React.FC<Props> = ({ stats, rangeMeta }) => {
    const { t } = useTranslation();
    const {
        activeGuests,
        searchingBuggies,
        onTripBuggies,
        buggyCompletedInPeriod,
        buggyCancelledInPeriod,
        servicesCompletedInPeriod,
        totalOpenWorkload,
    } = stats;

    const completedTitlePreset = {
        day: t('sv_completed_today'),
        week: t('sv_completed_this_week'),
        month: t('sv_completed_this_month'),
    } as const;

    const completedHeading =
        rangeMeta.kind === 'preset'
            ? completedTitlePreset[rangeMeta.period]
            : t('sv_completed_custom_range');

    const completedSub =
        rangeMeta.kind === 'custom'
            ? formatYmdRange(rangeMeta.fromYmd, rangeMeta.toYmd)
            : t('sv_buggy_trips_in_range');

    return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white px-3.5 py-3 rounded-lg border border-black/5 shadow-sm">
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-1.5">
                    <Users size={16} />
                    <span className="font-medium">{t('sv_guests')}</span>
                </div>
                <span className="text-3xl font-bold text-gray-900 tabular-nums">{activeGuests}</span>
                <div className="text-sm text-gray-500 mt-1">
                    {totalOpenWorkload} {t('sv_sum_pending')}
                </div>
            </div>

            <div className="bg-white px-3.5 py-3 rounded-lg border border-black/5 shadow-sm">
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-1.5">
                    <Car size={16} />
                    <span className="font-medium">{t('sv_fleet')}</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-3xl font-bold text-gray-900 tabular-nums">{searchingBuggies + onTripBuggies}</span>
                    <span className="text-sm text-gray-500">{t('sv_fleet_active')}</span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm mt-1">
                    <span className="text-amber-600 tabular-nums">{searchingBuggies} {t('sv_fleet_searching')}</span>
                    <span className="text-blue-600 tabular-nums">{onTripBuggies} {t('sv_fleet_on_trip')}</span>
                </div>
            </div>

            <div className="bg-white px-3.5 py-3 rounded-lg border border-black/5 shadow-sm">
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-1.5">
                    <CheckCircle size={16} />
                    <span className="font-medium">{completedHeading}</span>
                </div>
                <span className="text-3xl font-bold text-gray-900 tabular-nums">{buggyCompletedInPeriod}</span>
                <div className="text-sm text-gray-500 mt-1">
                    {servicesCompletedInPeriod} {t('sv_sum_services_done')}
                </div>
            </div>

            <div className="bg-white px-3.5 py-3 rounded-lg border border-black/5 shadow-sm">
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-1.5">
                    <AlertTriangle size={16} />
                    <span className="font-medium">{t('sv_sum_cancelled')}</span>
                </div>
                <span className="text-3xl font-bold text-gray-900 tabular-nums">{buggyCancelledInPeriod}</span>
                <p className="text-xs text-gray-400 mt-1">{completedSub}</p>
            </div>
        </div>
    );
};

export default KPICards;
