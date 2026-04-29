import React from 'react';
import type { RidesOverTimeData, AvgWaitTimeData, FleetStatusData, DriverPerformanceData } from '../types';

interface Props {
  rides: RidesOverTimeData | null;
  wait: AvgWaitTimeData | null;
  fleet: FleetStatusData | null;
  drivers: DriverPerformanceData | null;
}

function Card({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="bg-white border border-gray-200/80 rounded-2xl p-3 shadow-sm min-h-[4.5rem] flex flex-col justify-center">
      <p className="text-[11px] font-medium text-gray-500 leading-tight">{label}</p>
      <p className="text-xl sm:text-2xl font-bold text-gray-900 mt-0.5 tabular-nums leading-none">{value}</p>
      {sub && <p className="text-[10px] text-gray-400 mt-1 leading-snug line-clamp-2">{sub}</p>}
    </div>
  );
}

function Skeleton() {
  return <div className="bg-gray-100/90 rounded-2xl h-[4.5rem] animate-pulse" />;
}

export const KPISummaryRow: React.FC<Props> = ({ rides, wait, fleet, drivers }) => {
  const totalRides = rides ? rides.data.reduce((s, n) => s + n, 0) : null;
  const avgWait = wait?.avgWaitMinutes ?? null;
  const fleetLive = fleet ? `${fleet.active} / ${fleet.total}` : null;
  const onTimeRate = drivers?.drivers.length
    ? (
        (drivers.drivers.reduce((s, d) => s + d.completedRides, 0) /
          Math.max(1, drivers.drivers.reduce((s, d) => s + d.totalRides, 0))) *
        100
      ).toFixed(1)
    : null;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
      {totalRides !== null ? (
        <Card label="Tổng chuyến" value={totalRides} sub="Trong kỳ đang chọn" />
      ) : (
        <Skeleton />
      )}
      {avgWait !== null ? (
        <Card label="Chờ TB" value={`${avgWait} phút`} sub="Từ lúc đặt đến khi tài xế nhận" />
      ) : (
        <Skeleton />
      )}
      {fleetLive !== null ? (
        <Card label="Đội xe (hiện tại)" value={fleetLive} sub="Đang hoạt động / tổng xe" />
      ) : (
        <Skeleton />
      )}
      {onTimeRate !== null ? (
        <Card label="Tỷ lệ hoàn thành" value={`${onTimeRate}%`} sub="Hoàn thành / tổng chuyến trong kỳ" />
      ) : (
        <Skeleton />
      )}
    </div>
  );
};
