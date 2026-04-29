import React from 'react';
import { Calendar } from 'lucide-react';

export const EventListBlock: React.FC<{ title?: string; items?: any[] }> = ({ title, items }) => {
  if (!items?.length) return null;
  return (
    <div className="space-y-1.5">
      {title && <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">{title}</p>}
      <div className="space-y-1">
        {items.map((evt, i) => (
          <div key={i} className="flex items-start gap-2 bg-blue-50/50 rounded-lg px-2.5 py-2 border border-blue-100">
            <Calendar size={13} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-extrabold text-gray-900">{evt.title}</p>
              <p className="text-[10px] text-blue-600 font-bold">{evt.date} · {evt.time}</p>
              {evt.location && <p className="text-[10px] text-gray-500">{evt.location}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
