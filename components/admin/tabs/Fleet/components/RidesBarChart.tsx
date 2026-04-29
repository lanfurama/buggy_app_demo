import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import type { RidesOverTimeData } from '../types';
import { exportToCSV } from '../utils/exportCSV';

interface Props { data: RidesOverTimeData | null; loading: boolean; error: string | null; }

function Skeleton() { return <div className="h-36 bg-gray-100 rounded-xl animate-pulse" />; }

export const RidesBarChart: React.FC<Props> = ({ data, loading, error }) => {
  const total = data ? data.data.reduce((s, n) => s + n, 0) : 0;
  const chartData = data ? data.labels.map((label, i) => ({ label, count: data.data[i] })) : [];

  const handleExport = () => {
    if (!data) return;
    exportToCSV('rides-over-time.csv', ['ngay', 'so_chuyen'],
      data.labels.map((l, i) => [l, data.data[i]]));
  };

  return (
    <div className="bg-white border border-gray-200/80 rounded-2xl p-3 shadow-sm h-full flex flex-col min-h-0">
      <div className="flex items-start justify-between gap-2 mb-2 shrink-0">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Chuyến theo thời gian</h3>
          {data && (
            <p className="text-[11px] text-gray-500 mt-0.5">
              Tổng <span className="font-semibold text-gray-700 tabular-nums">{total}</span> chuyến
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={!data}
          className="text-[11px] text-[#378ADD] hover:underline disabled:opacity-40 shrink-0"
        >
          Xuất CSV
        </button>
      </div>
      {loading && <Skeleton />}
      {error && <p className="text-xs text-red-600 py-6 text-center">{error}</p>}
      {!loading && !error && data && chartData.every((d) => d.count === 0) && (
        <p className="text-xs text-gray-400 py-6 text-center">Không có chuyến trong kỳ này</p>
      )}
      {!loading && !error && data && chartData.some((d) => d.count > 0) && (
        <div className="h-[168px] w-full">
          <ResponsiveContainer width="100%" height={168}>
            <BarChart data={chartData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 9 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 9 }} allowDecimals={false} width={28} />
              <Tooltip formatter={(v: number) => [v, 'Chuyến']} />
              <Bar dataKey="count" fill="#378ADD" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
