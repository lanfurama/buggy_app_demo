import { useState, useEffect, useCallback, type Dispatch, type SetStateAction } from 'react';

import { apiClient } from '../../../../../services/apiClient';
import type {
  FilterState, RidesOverTimeData, AvgWaitTimeData,
  DriverPerformanceData, FleetStatusData, ReportState,
} from '../types';

const FLEET_POLL_MS = 30_000;

function initial<T>(): ReportState<T> { return { data: null, loading: true, error: null }; }

function buildParams(f: FilterState) {
  const p = new URLSearchParams({ range: f.range });
  if (f.range === 'custom' && f.from) p.set('from', f.from);
  if (f.range === 'custom' && f.to) p.set('to', f.to);
  return p.toString();
}

export function useReportData() {
  const today = new Date().toISOString().split('T')[0];
  const [filter, setFilter] = useState<FilterState>({ range: 'today', from: today, to: today });

  const [rides, setRides] = useState<ReportState<RidesOverTimeData>>(initial());
  const [wait, setWait] = useState<ReportState<AvgWaitTimeData>>(initial());
  const [drivers, setDrivers] = useState<ReportState<DriverPerformanceData>>(initial());
  const [fleet, setFleet] = useState<ReportState<FleetStatusData>>(initial());

  async function fetchOne<T>(
    endpoint: string,
    setter: Dispatch<SetStateAction<ReportState<T>>>
  ) {
    setter(prev => ({ ...prev, loading: true, error: null }));
    try {
      const data = await apiClient.get<T>(endpoint);
      setter({ data, loading: false, error: null });
    } catch (e: any) {
      setter({ data: null, loading: false, error: e.message ?? 'Failed to load' });
    }
  }

  const fetchAll = useCallback((f: FilterState) => {
    const q = buildParams(f);
    fetchOne(`/reports/rides-over-time?${q}`, setRides);
    fetchOne(`/reports/avg-wait-time?${q}`, setWait);
    fetchOne(`/reports/driver-performance?${q}`, setDrivers);
  }, []);

  const fetchFleet = useCallback(() => {
    fetchOne('/reports/fleet-status', setFleet);
  }, []);

  // Fetch on filter change
  useEffect(() => { fetchAll(filter); }, [filter, fetchAll]);

  // Fetch fleet on mount + poll every 30s
  useEffect(() => {
    fetchFleet();
    const id = setInterval(fetchFleet, FLEET_POLL_MS);
    return () => clearInterval(id);
  }, [fetchFleet]);

  const applyFilter = useCallback((f: FilterState) => { setFilter(f); }, []);
  const refresh = useCallback(() => { fetchAll(filter); fetchFleet(); }, [filter, fetchAll, fetchFleet]);

  return { filter, applyFilter, refresh, rides, wait, drivers, fleet };
}
