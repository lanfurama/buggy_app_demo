import { useState, useEffect, useCallback } from 'react';
import {
  getHistoricalRideReports,
  getReportStatistics,
  exportRidesToCSV,
  ReportStatistics,
} from '../../../services/dataService';
import { RideRequest, User, UserRole } from '../../../types';
import { ReportPeriod } from '../types';

export function useReportFilters(viewMode: string, users: User[]) {
  const [reportRides, setReportRides] = useState<RideRequest[]>([]);
  const [reportStats, setReportStats] = useState<ReportStatistics | null>(null);
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('day');
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [reportDriverId, setReportDriverId] = useState('');
  const [isLoadingReports, setIsLoadingReports] = useState(false);

  const buildParams = useCallback(() => {
    const params: any = {};
    if (reportPeriod === 'custom') {
      if (reportStartDate) params.startDate = reportStartDate;
      if (reportEndDate) params.endDate = reportEndDate;
    } else {
      params.period = reportPeriod;
    }
    if (reportDriverId) params.driverId = reportDriverId;
    return params;
  }, [reportPeriod, reportStartDate, reportEndDate, reportDriverId]);

  // Auto-load when switching to REPORTS view
  useEffect(() => {
    if (viewMode !== 'REPORTS') return;

    const loadReports = async () => {
      setIsLoadingReports(true);
      try {
        const params = buildParams();
        const [ridesData, statsData] = await Promise.all([
          getHistoricalRideReports(params),
          getReportStatistics(params),
        ]);
        setReportRides(ridesData);
        setReportStats(statsData);
      } catch (error) {
        console.error('Failed to load reports:', error);
      } finally {
        setIsLoadingReports(false);
      }
    };

    loadReports();
  }, [viewMode, reportPeriod, reportStartDate, reportEndDate, reportDriverId]);

  const handleExportCSV = useCallback(async () => {
    try {
      const params = buildParams();
      await exportRidesToCSV(params);
    } catch (error) {
      console.error('Failed to export CSV:', error);
    }
  }, [buildParams]);

  const drivers = users.filter((u) => u.role === UserRole.DRIVER);

  return {
    reportRides,
    reportStats,
    reportPeriod,
    setReportPeriod,
    reportStartDate,
    setReportStartDate,
    reportEndDate,
    setReportEndDate,
    reportDriverId,
    setReportDriverId,
    isLoadingReports,
    handleExportCSV,
    drivers,
  };
}
