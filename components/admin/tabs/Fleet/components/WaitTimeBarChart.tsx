import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from 'recharts';
import type { AvgWaitTimeData } from '../types';
import { exportToCSV } from '../utils/exportCSV';

interface Props { data: AvgWaitTimeData | null; loading: boolean; error: string | null; }

function barColor(minutes: number) {
  if (minutes >= 10) return '#D85A30';
  if (minutes >= 5) return '#BA7517';
  return '#1D9E75';
}

function Skeleton() { return <div className="h-36 bg-gray-100 rounded-xl animate-pulse" />; }

export const WaitTimeBarChart: React.FC<Props> = ({ data, loading, error }) => {
  const chartData = data?.byPeriod.map((p) => ({ label: p.label, minutes: p.avgMinutes })) ?? [];

  const handleExport = () => {
    if (!data) return;
    exportToCSV('avg-wait-time.csv', ['ngay', 'cho_tb_phut'],
      data.byPeriod.map((p) => [p.label, p.avgMinutes]));
  };

  return (
    <div className="bg-white border border-gray-200/80 rounded-2xl p-3 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Thời gian chờ trung bình</h3>
          {data && (
            <p className="text-[11px] text-gray-500 mt-0.5 flex flex-wrap items-center gap-1.5">
              <span>
                Trung bình kỳ:{' '}
                <strong className="text-gray-800 tabular-nums">{data.avgWaitMinutes} phút</strong>
              </span>
              <span
                className={`inline-block w-2 h-2 rounded-full shrink-0 ${
                  data.avgWaitMinutes >= 10 ? 'bg-[#D85A30]' : data.avgWaitMinutes >= 5 ? 'bg-[#BA7517]' : 'bg-[#1D9E75]'
                }`}
                title={data.avgWaitMinutes >= 10 ? 'Cao' : data.avgWaitMinutes >= 5 ? 'Trung bình' : 'Thấp'}
                aria-hidden
              />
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
      {!loading && !error && data && chartData.length === 0 && (
        <p className="text-xs text-gray-400 py-6 text-center">Không có dữ liệu chờ trong kỳ</p>
      )}
      {!loading && !error && data && chartData.length > 0 && (
        <div className="h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="label" tick={{ fontSize: 9 }} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 9 }} width={28} tickFormatter={(v) => `${v}`} />
              <Tooltip formatter={(v: number) => [`${v} phút`, 'Chờ TB']} />
              <Bar dataKey="minutes" radius={[4, 4, 0, 0]}>
                {chartData.map((entry, i) => (
                  <Cell key={i} fill={barColor(entry.minutes)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
