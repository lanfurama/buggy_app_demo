import { useState, useEffect } from 'react';
import {
  getDriverPerformanceStats,
  DriverPerformanceStats,
} from '../../../services/dataService';
import { User, UserRole } from '../../../types';
import { PerformancePeriod } from '../types';

export function usePerformanceFilters(viewMode: string, users: User[]) {
  const [driverPerformanceStats, setDriverPerformanceStats] = useState<DriverPerformanceStats[]>([]);
  const [performancePeriod, setPerformancePeriod] = useState<PerformancePeriod>('week');
  const [performanceDriverId, setPerformanceDriverId] = useState('');
  const [isLoadingPerformance, setIsLoadingPerformance] = useState(false);

  useEffect(() => {
    if (viewMode !== 'PERFORMANCE') return;

    const loadPerformanceStats = async () => {
      setIsLoadingPerformance(true);
      try {
        const params: any = {
          period: performancePeriod,
        };
        if (performanceDriverId) {
          params.driverId = performanceDriverId;
        }
        const stats = await getDriverPerformanceStats(params);
        setDriverPerformanceStats(stats);
      } catch (error) {
        console.error('Failed to load driver performance stats:', error);
      } finally {
        setIsLoadingPerformance(false);
      }
    };

    loadPerformanceStats();
  }, [viewMode, performancePeriod, performanceDriverId]);

  const drivers = users.filter((u) => u.role === UserRole.DRIVER);

  return {
    driverPerformanceStats,
    performancePeriod,
    setPerformancePeriod,
    performanceDriverId,
    setPerformanceDriverId,
    isLoadingPerformance,
    drivers,
  };
}
