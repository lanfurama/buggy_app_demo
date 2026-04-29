import React from 'react';
import { useReportData } from './hooks/useReportData';
import { ReportFilterBar } from './components/ReportFilterBar';
import { KPISummaryRow } from './components/KPISummaryRow';
import { RidesBarChart } from './components/RidesBarChart';
import { FleetDonutChart } from './components/FleetDonutChart';
import { WaitTimeBarChart } from './components/WaitTimeBarChart';
import { DriverPerformanceTable } from './components/DriverPerformanceTable';

export const FleetReport: React.FC = () => {
  const { filter, applyFilter, rides, wait, drivers, fleet } = useReportData();

  return (
    <div className="space-y-3 sm:space-y-4 w-full min-w-0">
      <ReportFilterBar current={filter} onApply={applyFilter} />

      <section aria-label="Chỉ số tổng quan">
        <KPISummaryRow
          rides={rides.data}
          wait={wait.data}
          fleet={fleet.data}
          drivers={drivers.data}
        />
      </section>

      <section aria-label="Biểu đồ" className="space-y-3">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 items-stretch">
          <div className="lg:col-span-2 min-h-0">
            <RidesBarChart data={rides.data} loading={rides.loading} error={rides.error} />
          </div>
          <div className="lg:col-span-1 min-h-0">
            <FleetDonutChart data={fleet.data} loading={fleet.loading} error={fleet.error} />
          </div>
        </div>
        <WaitTimeBarChart data={wait.data} loading={wait.loading} error={wait.error} />
      </section>

      <section aria-label="Hiệu suất tài xế">
        <DriverPerformanceTable data={drivers.data} loading={drivers.loading} error={drivers.error} />
      </section>
    </div>
  );
};
