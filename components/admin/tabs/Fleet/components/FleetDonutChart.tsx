import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import type { FleetStatusData } from '../types';

interface Props { data: FleetStatusData | null; loading: boolean; error: string | null; }

const COLORS = { active: '#1D9E75', idle: '#BA7517', offline: '#888780' };
const LABELS = { active: 'Đang chạy', idle: 'Chờ việc', offline: 'Ngoại tuyến' };

function Skeleton() { return <div className="h-36 bg-gray-100 rounded-xl animate-pulse" />; }

export const FleetDonutChart: React.FC<Props> = ({ data, loading, error }) => {
  const chartData = data
    ? [
        { name: LABELS.active, value: data.active, key: 'active' as const },
        { name: LABELS.idle, value: data.idle, key: 'idle' as const },
        { name: LABELS.offline, value: data.offline, key: 'offline' as const },
      ].filter((d) => d.value > 0)
    : [];

  const renderData = chartData.length ? chartData : [{ name: 'Không có dữ liệu', value: 1, key: 'offline' as const }];

  return (
    <div className="bg-white border border-gray-200/80 rounded-2xl p-3 shadow-sm h-full flex flex-col min-h-0">
      <h3 className="text-sm font-semibold text-gray-800 mb-2 shrink-0">Trạng thái đội xe</h3>
      {loading && <Skeleton />}
      {error && <p className="text-xs text-red-600 py-6 text-center">{error}</p>}
      {!loading && !error && data && (
        <>
          <div className="relative flex-1 flex items-center justify-center min-h-[150px] max-h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={renderData}
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  dataKey="value"
                  labelLine={false}
                >
                  {renderData.map((entry, i) => (
                    <Cell key={i} fill={COLORS[entry.key]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(v: number, name: string) =>
                    chartData.length ? [v, name] : ['—', 'Không có dữ liệu']}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-bold text-gray-900 tabular-nums">{data.total}</span>
              <span className="text-[10px] text-gray-500">xe</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-1 text-[10px] text-gray-600">
            {(['active', 'idle', 'offline'] as const).map((k) => (
              <span key={k}>
                <span className="font-medium">{LABELS[k]}:</span>{' '}
                <strong className="tabular-nums text-gray-800">{data[k]}</strong>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
};
