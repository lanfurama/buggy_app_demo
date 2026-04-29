import React, { useState, useMemo } from 'react';
import type { DriverStat, DriverPerformanceData } from '../types';
import { exportToCSV } from '../utils/exportCSV';

interface Props { data: DriverPerformanceData | null; loading: boolean; error: string | null; }

type SortKey = keyof Omit<DriverStat, 'driverId' | 'driverName'>;
const PAGE_SIZE = 8;

function Skeleton() { return <div className="h-40 bg-gray-100 rounded-xl animate-pulse" />; }

export const DriverPerformanceTable: React.FC<Props> = ({ data, loading, error }) => {
  const [sortKey, setSortKey] = useState<SortKey>('completedRides');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(0);
  const [showAll, setShowAll] = useState(false);

  const sorted = useMemo(() => {
    if (!data?.drivers) return [];
    return [...data.drivers].sort((a, b) =>
      sortAsc ? (a[sortKey] as number) - (b[sortKey] as number)
        : (b[sortKey] as number) - (a[sortKey] as number),
    );
  }, [data, sortKey, sortAsc]);

  const topId = sorted.length ? sorted[0].driverId : null;
  const bottomId = sorted.length > 1 ? [...sorted].sort((a, b) => a.completedRides - b.completedRides)[0].driverId : null;

  const pages = Math.ceil(sorted.length / PAGE_SIZE);
  const visible = sorted.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  const totals = data?.drivers.reduce((acc, d) => ({
    totalRides: acc.totalRides + d.totalRides,
    completedRides: acc.completedRides + d.completedRides,
    cancelledRides: acc.cancelledRides + d.cancelledRides,
    avgWaitTime: acc.avgWaitTime + d.avgWaitTime,
    onTimeRate: acc.onTimeRate + d.onTimeRate,
    avgRidesPerHour: acc.avgRidesPerHour + d.avgRidesPerHour,
  }), { totalRides: 0, completedRides: 0, cancelledRides: 0, avgWaitTime: 0, onTimeRate: 0, avgRidesPerHour: 0 });

  const n = data?.drivers.length || 1;

  const handleExport = () => {
    if (!data) return;
    exportToCSV('driver-performance.csv',
      ['Tai_xe', 'Tong', 'Hoan_thanh', 'Huy', 'Cho_TB_phut', 'Ty_le_pct', 'Chuyen_gio'],
      data.drivers.map((d) => [d.driverName, d.totalRides, d.completedRides, d.cancelledRides,
        d.avgWaitTime, d.onTimeRate, d.avgRidesPerHour]));
  };

  const TH = ({ label, sk }: { label: string; sk: SortKey }) => (
    <th
      className="px-2 py-2 text-left text-[10px] font-semibold text-gray-600 cursor-pointer select-none hover:text-[#378ADD] whitespace-nowrap touch-manipulation"
      onClick={() => {
        if (sortKey === sk) setSortAsc((a) => !a);
        else { setSortKey(sk); setSortAsc(false); }
        setPage(0);
      }}
    >
      {label}{sortKey === sk ? (sortAsc ? ' ↑' : ' ↓') : ''}
    </th>
  );

  return (
    <div className="bg-white border border-gray-200/80 rounded-2xl p-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h3 className="text-sm font-semibold text-gray-800">Tài xế (theo kỳ)</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="text-[11px] text-gray-500 hover:text-gray-800"
          >
            {showAll ? 'Thu gọn cột' : 'Thêm cột'}
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={!data}
            className="text-[11px] text-[#378ADD] hover:underline disabled:opacity-40"
          >
            Xuất CSV
          </button>
        </div>
      </div>
      {loading && <Skeleton />}
      {error && <p className="text-xs text-red-600 py-4 text-center">{error}</p>}
      {!loading && !error && data && (
        <>
          <div className="text-[10px] text-gray-400 mb-1 sm:hidden">← Vuốt ngang để xem thêm →</div>
          <div className="overflow-x-auto overscroll-x-contain -mx-3 px-3 sm:mx-0 sm:px-0">
            <table className="w-full text-xs">
              <thead className="bg-gray-50/90">
                <tr>
                  <th className="px-2 py-2 text-left text-[10px] font-semibold text-gray-600">Tài xế</th>
                  <TH label="Tổng" sk="totalRides" />
                  <TH label="Xong" sk="completedRides" />
                  {showAll && <TH label="Hủy" sk="cancelledRides" />}
                  <TH label="Chờ TB" sk="avgWaitTime" />
                  <TH label="Hoàn thành %" sk="onTimeRate" />
                  {showAll && <TH label="Chuyến/giờ" sk="avgRidesPerHour" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visible.map((d) => (
                  <tr
                    key={d.driverId}
                    className={d.driverId === topId ? 'bg-emerald-50/60' : d.driverId === bottomId ? 'bg-red-50/40' : ''}
                  >
                    <td className="px-2 py-2 font-medium text-gray-800 whitespace-nowrap max-w-[10rem] truncate" title={d.driverName}>
                      {d.driverName}
                    </td>
                    <td className="px-2 py-2 text-gray-600 tabular-nums">{d.totalRides}</td>
                    <td className="px-2 py-2 text-gray-600 tabular-nums">{d.completedRides}</td>
                    {showAll && <td className="px-2 py-2 text-gray-600 tabular-nums">{d.cancelledRides}</td>}
                    <td className="px-2 py-2 text-gray-600 whitespace-nowrap tabular-nums">{d.avgWaitTime} phút</td>
                    <td className="px-2 py-2 text-gray-600 tabular-nums">{d.onTimeRate}%</td>
                    {showAll && <td className="px-2 py-2 text-gray-600 tabular-nums">{d.avgRidesPerHour}</td>}
                  </tr>
                ))}
                {totals && (
                  <tr className="bg-gray-50 font-semibold text-gray-700 border-t border-gray-200">
                    <td className="px-2 py-1.5">TB / tổng</td>
                    <td className="px-2 py-1.5 tabular-nums">{totals.totalRides}</td>
                    <td className="px-2 py-1.5 tabular-nums">{totals.completedRides}</td>
                    {showAll && <td className="px-2 py-1.5 tabular-nums">{totals.cancelledRides}</td>}
                    <td className="px-2 py-1.5 tabular-nums">{(totals.avgWaitTime / n).toFixed(1)} phút</td>
                    <td className="px-2 py-1.5 tabular-nums">{(totals.onTimeRate / n).toFixed(1)}%</td>
                    {showAll && <td className="px-2 py-1.5 tabular-nums">{(totals.avgRidesPerHour / n).toFixed(2)}</td>}
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex justify-center gap-1 mt-2 flex-wrap">
              {Array.from({ length: pages }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPage(i)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs min-w-[36px] min-h-[36px] touch-manipulation ${i === page ? 'bg-[#378ADD] text-white' : 'border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
};
