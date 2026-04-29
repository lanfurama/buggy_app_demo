import React from 'react';

export const TableBlock: React.FC<{
  title?: string;
  headers?: string[];
  rows?: string[][];
}> = ({ title, headers, rows }) => {
  if (!rows?.length) return null;

  return (
    <div className="space-y-1.5">
      {title && <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">{title}</p>}
      <div className="overflow-x-auto rounded-xl border border-gray-200 shadow-sm">
        <table className="w-full text-[12px]">
          {headers && headers.length > 0 && (
            <thead>
              <tr className="bg-emerald-50/80">
                {headers.map((h, i) => (
                  <th key={i} className="px-3 py-2 text-left font-black text-emerald-800 whitespace-nowrap border-b border-emerald-100">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                {row.map((cell, j) => (
                  <td key={j} className="px-3 py-1.5 font-bold text-gray-700 whitespace-nowrap border-b border-gray-50">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
