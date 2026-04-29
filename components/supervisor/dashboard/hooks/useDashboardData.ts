import { useState, useEffect, useCallback, useMemo } from 'react';
import {
    getDashboardStats,
    getDriverPerformanceStats,
    getDeptServiceStats,
    type DashboardStatsQuery,
} from '../../../../services/dataService';
import {
    DashboardStats,
    DriverStat,
    DeptServiceStat,
    DriverPeriod,
    DashboardTimeMode,
    DashboardRangeMeta,
    DEFAULT_STATS,
} from '../types';

const POLL_INTERVAL_MS = 3000;

const ymdToday = (): string => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

export const useDashboardData = () => {
    const [stats, setStats] = useState<DashboardStats>(DEFAULT_STATS);
    const [driverStats, setDriverStats] = useState<DriverStat[]>([]);
    const [deptStats, setDeptStats] = useState<DeptServiceStat[]>([]);
    const [timeMode, setTimeMode] = useState<DashboardTimeMode>('preset');
    const [presetPeriod, setPresetPeriod] = useState<DriverPeriod>('day');
    const [customFrom, setCustomFrom] = useState(ymdToday);
    const [customTo, setCustomTo] = useState(ymdToday);
    const [appliedCustomFrom, setAppliedCustomFrom] = useState(ymdToday);
    const [appliedCustomTo, setAppliedCustomTo] = useState(ymdToday);
    const [isLoading, setIsLoading] = useState(true);

    const statsQuery: DashboardStatsQuery = useMemo(() => {
        if (timeMode === 'custom') {
            return {
                kind: 'custom',
                startDate: appliedCustomFrom,
                endDate: appliedCustomTo,
            };
        }
        return { kind: 'preset', period: presetPeriod };
    }, [timeMode, presetPeriod, appliedCustomFrom, appliedCustomTo]);

    const rangeMeta: DashboardRangeMeta = useMemo(() => {
        if (timeMode === 'custom') {
            return { kind: 'custom', fromYmd: appliedCustomFrom, toYmd: appliedCustomTo };
        }
        return { kind: 'preset', period: presetPeriod };
    }, [timeMode, presetPeriod, appliedCustomFrom, appliedCustomTo]);

    const fetchStats = useCallback(async (query: DashboardStatsQuery) => {
        try {
            const data = await getDashboardStats(query);
            setStats(data);
        } catch (error) {
            console.error('Failed to load dashboard stats:', error);
        }
    }, []);

    const fetchDeptStats = useCallback(async (query: DashboardStatsQuery) => {
        try {
            const params =
                query.kind === 'custom'
                    ? { startDate: query.startDate, endDate: query.endDate }
                    : { period: query.period };
            const data = await getDeptServiceStats(params);
            setDeptStats(data);
        } catch (error) {
            console.error('Failed to load dept service stats:', error);
        }
    }, []);

    const fetchDriverStats = useCallback(async (query: DashboardStatsQuery) => {
        try {
            const params =
                query.kind === 'custom'
                    ? { startDate: query.startDate, endDate: query.endDate }
                    : { period: query.period };
            const data = await getDriverPerformanceStats(params);
            const mapped: DriverStat[] = data.map((d) => ({
                ...d,
                driver_id: String(d.driver_id),
                avg_trip_time: d.avg_trip_time,
                rating_count: d.rating_count,
            }));
            const avgTimeSum = (d: DriverStat) => {
                const r = d.avg_response_time ?? 0;
                const tr = d.avg_trip_time ?? 0;
                if (r <= 0 && tr <= 0) return Number.POSITIVE_INFINITY;
                return r + tr;
            };
            mapped.sort((a, b) => {
                const ra = a.total_rides ?? 0;
                const rb = b.total_rides ?? 0;
                if (rb !== ra) return rb - ra;
                return avgTimeSum(a) - avgTimeSum(b);
            });
            setDriverStats(mapped);
        } catch (error) {
            console.error('Failed to load driver performance stats:', error);
        }
    }, []);

    const applyCustomRange = useCallback(() => {
        let from = customFrom;
        let to = customTo;
        if (from > to) {
            const x = from;
            from = to;
            to = x;
        }
        setAppliedCustomFrom(from);
        setAppliedCustomTo(to);
        setTimeMode('custom');
    }, [customFrom, customTo]);

    useEffect(() => {
        const init = async () => {
            setIsLoading(true);
            await Promise.all([fetchStats(statsQuery), fetchDriverStats(statsQuery), fetchDeptStats(statsQuery)]);
            setIsLoading(false);
        };
        init();

        const poller = setInterval(async () => {
            await Promise.all([fetchStats(statsQuery), fetchDriverStats(statsQuery), fetchDeptStats(statsQuery)]);
        }, POLL_INTERVAL_MS);

        return () => clearInterval(poller);
    }, [statsQuery, fetchStats, fetchDriverStats, fetchDeptStats]);

    const selectPreset = useCallback((p: DriverPeriod) => {
        setPresetPeriod(p);
        setTimeMode('preset');
    }, []);

    return {
        stats,
        driverStats,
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
    };
};
