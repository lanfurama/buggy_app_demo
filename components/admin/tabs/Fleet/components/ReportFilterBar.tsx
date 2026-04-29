import React, { useState } from 'react';
import type { FilterState, RangeType } from '../types';

interface Props { current: FilterState; onApply: (f: FilterState) => void; }

const RANGES: { key: RangeType; label: string }[] = [
  { key: 'today', label: 'Hôm nay' },
  { key: '7days', label: '7 ngày' },
  { key: 'month', label: 'Tháng này' },
  { key: 'custom', label: 'Tùy chọn' },
];

export const ReportFilterBar: React.FC<Props> = ({ current, onApply }) => {
  const [local, setLocal] = useState<FilterState>(current);
  const today = new Date().toISOString().split('T')[0];

  const select = (range: RangeType) => {
    const next: FilterState = { ...local, range };
    setLocal(next);
    if (range !== 'custom') onApply(next);
  };

  const apply = () => {
    if (local.range === 'custom' && local.from && local.to) onApply(local);
  };

  const btnBase =
    'px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors min-h-[40px] sm:min-h-[38px] touch-manipulation';
  const active = 'bg-[#378ADD] text-white shadow-sm';
  const inactive = 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50';

  return (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 bg-white border border-gray-200/80 rounded-2xl p-2 sm:p-2.5 shadow-sm">
      {RANGES.map((r) => (
        <button
          key={r.key}
          type="button"
          onClick={() => select(r.key)}
          className={`${btnBase} ${local.range === r.key ? active : inactive}`}
        >
          {r.label}
        </button>
      ))}
      {local.range === 'custom' && (
        <>
          <input
            type="date"
            max={today}
            value={local.from}
            onChange={(e) => setLocal((p) => ({ ...p, from: e.target.value }))}
            className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs min-h-[38px] w-full sm:w-auto flex-1 min-w-[8rem]"
          />
          <span className="text-gray-400 text-xs shrink-0">→</span>
          <input
            type="date"
            max={today}
            min={local.from}
            value={local.to}
            onChange={(e) => setLocal((p) => ({ ...p, to: e.target.value }))}
            className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs min-h-[38px] w-full sm:w-auto flex-1 min-w-[8rem]"
          />
          <button
            type="button"
            onClick={apply}
            disabled={!local.from || !local.to}
            className={`${btnBase} w-full sm:w-auto ${local.from && local.to
              ? 'bg-[#378ADD] text-white hover:opacity-95'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
          >
            Áp dụng
          </button>
        </>
      )}
    </div>
  );
};
