import React from 'react';
import { MapPin } from 'lucide-react';

export const LocationListBlock: React.FC<{ title?: string; items?: any[] }> = ({ title, items }) => {
  if (!items?.length) return null;
  return (
    <div className="space-y-1.5">
      {title && <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">{title}</p>}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-1 px-1">
        {items.map((loc, i) => (
          <div key={i} className="flex-shrink-0 w-36 bg-emerald-50/50 rounded-xl border border-emerald-100 p-2.5">
            <div className="w-7 h-7 rounded-lg bg-emerald-100 flex items-center justify-center mb-1.5">
              <MapPin size={14} className="text-emerald-600" />
            </div>
            <p className="text-[12px] font-extrabold text-gray-900 leading-tight truncate">{loc.name}</p>
            {loc.description && <p className="text-[10px] text-gray-500 mt-0.5 line-clamp-2">{loc.description}</p>}
            {loc.type && <span className="text-[9px] font-black text-emerald-600 uppercase mt-1 block">{loc.type}</span>}
          </div>
        ))}
      </div>
    </div>
  );
};
