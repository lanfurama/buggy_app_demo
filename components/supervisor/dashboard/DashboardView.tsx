import React from 'react';
import { useTranslation } from '../../../contexts/LanguageContext';
import { useDashboardData } from './hooks/useDashboardData';
import { ActivityItem } from './types';
import DashboardHeader from './components/DashboardHeader';
import KPICards from './components/KPICards';
import DepartmentHealth from './components/DepartmentHealth';
import LiveActivityFeed from './components/LiveActivityFeed';
import StaffPerformance from './components/StaffPerformance';
import DashboardSkeleton from './components/DashboardSkeleton';

const buildFallbackActivity = (
    stats: ReturnType<typeof useDashboardData>['stats'],
    t: (key: string) => string,
): ActivityItem[] => {
    const { pendingDining, pendingSpa, pendingPool, pendingButler, searchingBuggies, onTripBuggies, buggyCompletedInPeriod } = stats;
    return ([
        pendingDining > 0 && { id: 'fb-dining', type: 'DINING' as const, roomNumber: t('sv_system'), details: `${pendingDining} ${t('sv_dining').toLowerCase()} ${t('sv_pending')}`, status: 'PENDING', timestamp: Date.now() },
        pendingSpa > 0 && { id: 'fb-spa', type: 'SPA' as const, roomNumber: t('sv_system'), details: `${pendingSpa} ${t('sv_spa').toLowerCase()} ${t('sv_pending')}`, status: 'PENDING', timestamp: Date.now() },
        pendingPool > 0 && { id: 'fb-pool', type: 'POOL' as const, roomNumber: t('sv_system'), details: `${pendingPool} ${t('sv_pool').toLowerCase()} ${t('sv_pending')}`, status: 'PENDING', timestamp: Date.now() },
        pendingButler > 0 && { id: 'fb-butler', type: 'BUTLER' as const, roomNumber: t('sv_system'), details: `${pendingButler} ${t('sv_butler').toLowerCase()} ${t('sv_pending')}`, status: 'PENDING', timestamp: Date.now() },
        {
            id: 'fb-buggy',
            type: 'BUGGY' as const,
            roomNumber: t('sv_fleet'),
            details: `${searchingBuggies} ${t('sv_fleet_searching')} · ${onTripBuggies} ${t('sv_fleet_on_trip')} · ${buggyCompletedInPeriod} ${t('sv_done')}`,
            status: searchingBuggies > 0 ? 'SEARCHING' : onTripBuggies > 0 ? 'ON_TRIP' : 'COMPLETED',
            timestamp: Date.now(),
        },
    ].filter(Boolean) as ActivityItem[]);
};

const DashboardView: React.FC = () => {
    const { t } = useTranslation();
    const {
        stats,
        deptStats,
        rangeMeta,
        timeMode,
        presetPeriod,
        customFrom,
        customTo,
        setCustomFrom,
        setCustomTo,
        selectPreset,
        applyCustomRange,
        isLoading,
    } = useDashboardData();

    if (isLoading) return <DashboardSkeleton />;

    const liveActivity = stats.recentActivity.length > 0 ? stats.recentActivity : buildFallbackActivity(stats, t);

    return (
        <div className="space-y-3 text-gray-800">
            <DashboardHeader
                timeMode={timeMode}
                presetPeriod={presetPeriod}
                customFrom={customFrom}
                customTo={customTo}
                onCustomFromChange={setCustomFrom}
                onCustomToChange={setCustomTo}
                onSelectPreset={selectPreset}
                onApplyCustom={applyCustomRange}
            />
            <KPICards stats={stats} rangeMeta={rangeMeta} />
            <DepartmentHealth
                pendingDining={stats.pendingDining}
                pendingSpa={stats.pendingSpa}
                pendingPool={stats.pendingPool}
                pendingButler={stats.pendingButler}
            />
            <StaffPerformance deptStats={deptStats} />
            <LiveActivityFeed activity={liveActivity} />
        </div>
    );
};

export default DashboardView;
