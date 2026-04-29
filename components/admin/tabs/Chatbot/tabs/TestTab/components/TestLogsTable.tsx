import React, { useState } from 'react';
import { TestLog } from '../types';

interface TestLogsTableProps {
  logs: TestLog[];
  onRefresh: (page: number) => void;
}

const PER_PAGE = 10;

export const TestLogsTable: React.FC<TestLogsTableProps> = ({ logs, onRefresh }) => {
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(logs.length / PER_PAGE));
  const paginated  = logs.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const prev = () => { const p = page - 1; setPage(p); onRefresh(p); };
  const next = () => { const p = page + 1; setPage(p); onRefresh(p); };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mt-2">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            {['Question', 'Provider', 'Model', 'Latency', 'Time'].map(h => (
              <th key={h} className="text-left px-3 py-2 text-xs font-semibold text-gray-500 uppercase whitespace-nowrap">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {paginated.length === 0 ? (
            <tr><td colSpan={5} className="text-center py-6 text-gray-400 text-sm">No logs yet</td></tr>
          ) : paginated.map(log => (
            <tr key={log.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-3 py-2 max-w-[200px] truncate text-gray-800 text-xs">{log.question}</td>
              <td className="px-3 py-2 text-gray-500 text-xs capitalize">{log.provider ?? '—'}</td>
              <td className="px-3 py-2 text-gray-500 text-xs">{log.model ?? '—'}</td>
              <td className="px-3 py-2 text-gray-500 text-xs whitespace-nowrap">
                {log.latency_ms != null ? `${log.latency_ms}ms` : '—'}
              </td>
              <td className="px-3 py-2 text-gray-400 text-xs whitespace-nowrap">
                {new Date(log.created_at).toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {totalPages > 1 && (
        <div className="flex justify-between items-center px-3 py-2 border-t border-gray-100 bg-gray-50 text-xs text-gray-500">
          <span>{logs.length} total</span>
          <div className="flex items-center gap-3">
            <button onClick={prev} disabled={page === 1} className="disabled:opacity-40 hover:text-gray-700">← Prev</button>
            <span>{page} / {totalPages}</span>
            <button onClick={next} disabled={page === totalPages} className="disabled:opacity-40 hover:text-gray-700">Next →</button>
          </div>
        </div>
      )}
    </div>
  );
};
