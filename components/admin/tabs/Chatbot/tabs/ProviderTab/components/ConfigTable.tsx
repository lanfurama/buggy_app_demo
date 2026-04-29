import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { ChatbotConfig } from '../types';

interface ConfigTableProps {
  configs: ChatbotConfig[];
  onEdit: (config: ChatbotConfig) => void;
  onDelete: (id: number) => void;
}

export const ConfigTable: React.FC<ConfigTableProps> = ({ configs, onEdit, onDelete }) => {
  if (configs.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center text-gray-500 font-medium">
        No AI providers configured yet
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Name</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Provider</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Model</th>
            <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Status</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {configs.map(c => (
            <tr key={c.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 font-medium text-gray-800">{c.label ?? '—'}</td>
              <td className="px-4 py-3 text-gray-600 capitalize">{c.provider}</td>
              <td className="px-4 py-3 text-gray-600">{c.model ?? '—'}</td>
              <td className="px-4 py-3">
                {c.is_active
                  ? <span className="text-emerald-600 font-semibold">🟢 Active</span>
                  : <span className="text-gray-400">⚫ Idle</span>
                }
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => onEdit(c)}
                    className="text-emerald-600 p-2 hover:bg-emerald-50 rounded-lg transition-colors"
                    title="Edit"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => onDelete(c.id)}
                    className="text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
