import React from 'react';
import { Car, Utensils, Scissors, Phone, Calendar, ChevronRight } from 'lucide-react';

const ACTION_ICONS: Record<string, React.ElementType> = {
  book_buggy: Car, order_food: Utensils, book_spa: Scissors,
  call_staff: Phone, view_events: Calendar, view_menu: Utensils,
};

export const ActionButtonsBlock: React.FC<{ buttons?: any[]; onAction?: (action: string) => void }> = ({ buttons, onAction }) => {
  if (!buttons?.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5 mt-1">
      {buttons.map((btn, i) => {
        const Icon = ACTION_ICONS[btn.action] || ChevronRight;
        const isPrimary = btn.variant === 'primary';
        return (
          <button key={i} onClick={() => onAction?.(btn.action)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-black transition-all active:scale-95 touch-manipulation min-h-[36px] ${isPrimary ? 'bg-emerald-600 text-white border border-emerald-700 shadow-sm' : 'bg-white text-emerald-700 border-2 border-emerald-200 hover:bg-emerald-50'}`}>
            <Icon size={13} />{btn.label}
          </button>
        );
      })}
    </div>
  );
};
