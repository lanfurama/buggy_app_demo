import React from 'react';
import { Utensils } from 'lucide-react';

export const MenuItemsBlock: React.FC<{ title?: string; items?: any[] }> = ({ title, items }) => {
  if (!items?.length) return null;
  return (
    <div className="space-y-1.5">
      {title && <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">{title}</p>}
      <div className="space-y-1">
        {items.slice(0, 6).map((item, i) => (
          <div key={i} className="flex items-center gap-2 bg-gray-50 rounded-lg px-2.5 py-2 border border-gray-100">
            <Utensils size={13} className="text-amber-500 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-extrabold text-gray-900 truncate">{item.name}</p>
              {item.description && <p className="text-[10px] text-gray-500 truncate">{item.description}</p>}
            </div>
            {item.price && (
              <span className="text-[11px] font-black text-emerald-700 flex-shrink-0 whitespace-nowrap">
                {Number(item.price).toLocaleString()} {item.currency || 'VND'}
              </span>
            )}
          </div>
        ))}
        {items.length > 6 && <p className="text-[10px] text-gray-400 font-bold text-center">+{items.length - 6} more</p>}
      </div>
    </div>
  );
};
