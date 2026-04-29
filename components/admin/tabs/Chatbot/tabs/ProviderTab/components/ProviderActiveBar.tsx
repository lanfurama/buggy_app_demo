import React from 'react';
import { Loader2 } from 'lucide-react';
import { ChatbotConfig } from '../types';

interface Props {
  configs: ChatbotConfig[];
  busy: number | 'deactivate' | null;
  onActivate: (id: number) => void;
  onDeactivateAll: () => void;
}

export const ProviderActiveBar: React.FC<Props> = ({
  configs, busy, onActivate, onDeactivateAll,
}) => {
  if (configs.length === 0) return null;

  const chipSpinner = (c: ChatbotConfig) =>
    busy === c.id || (busy === 'deactivate' && c.is_active);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 mb-4">
      <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Active provider</p>
      <p className="text-[11px] text-gray-400 mt-1">
        Click a provider to use it for chat. Click the highlighted one again to turn all providers off.
      </p>
      <div className="flex flex-wrap gap-2 mt-3" role="radiogroup" aria-label="Active AI provider">
        {configs.map(c => {
          const active = c.is_active;
          return (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={active}
              disabled={busy !== null}
              onClick={() => (active ? onDeactivateAll() : onActivate(c.id))}
              className={`
                flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold border-2 transition-all touch-manipulation
                disabled:opacity-60
                ${active
                  ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/50'}
              `}
            >
              {chipSpinner(c) ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden /> : null}
              <span className="truncate max-w-[14rem] text-left">{c.label ?? `Provider #${c.id}`}</span>
              <span className="opacity-80 shrink-0 capitalize">({c.provider})</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
