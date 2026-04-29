// Extracted from components/ServiceBooking.tsx — single menu item card, type-aware styling.
import React from 'react';
import { Plus, CheckCircle } from 'lucide-react';
import type { MenuItem } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { getLocalizedValue } from '../../../../utils/i18nUtils';

interface MenuItemCardProps {
  item: MenuItem;
  serviceType: string;
  addingItemId: string | null;
  onAdd: (item: MenuItem) => void;
}

export const MenuItemCard: React.FC<MenuItemCardProps> = ({ item, serviceType, addingItemId, onAdd }) => {
  const { t, language } = useTranslation();
  const name = getLocalizedValue(item, 'name', language);
  const desc = getLocalizedValue(item, 'description', language);
  const isAdding = addingItemId === item.id;
  const priceLabel = item.price > 0 ? `${item.price.toLocaleString('vi-VN')} VND` : t('complimentary');

  if (serviceType === 'DINING') return (
    <div className="relative flex justify-between items-start gap-3 overflow-hidden rounded-2xl px-4 py-4" style={{ background: 'linear-gradient(145deg, #fffbf5 0%, #fef3e2 100%)', border: '1px solid rgba(180,100,40,0.15)', boxShadow: '0 2px 16px -4px rgba(120,50,10,0.1), inset 0 1px 0 rgba(255,255,255,0.9)' }}>
      <div className="absolute top-0 left-0 w-20 h-20 pointer-events-none" style={{ background: 'radial-gradient(circle at top left, rgba(251,191,36,0.1) 0%, transparent 70%)' }} />
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-stone-800 text-base mb-1 leading-snug" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>{name}</h3>
        <p className="text-xs text-stone-500 line-clamp-2 mb-2.5 leading-relaxed">{desc}</p>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-orange-700" style={{ background: 'rgba(234,88,12,0.08)', border: '1px solid rgba(234,88,12,0.2)' }}>{priceLabel}</span>
      </div>
      <button onClick={() => onAdd(item)} className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${isAdding ? 'bg-emerald-500 text-white scale-110' : 'text-orange-700 bg-[rgba(234,88,12,0.09)] border border-[rgba(234,88,12,0.2)]'}`}>
        {isAdding ? <CheckCircle size={18} /> : <Plus size={18} />}
      </button>
    </div>
  );

  if (serviceType === 'POOL') return (
    <div className="relative flex justify-between items-start gap-3 overflow-hidden rounded-2xl px-4 py-4" style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(224,242,254,0.8) 100%)', border: '1px solid rgba(125,211,252,0.5)', boxShadow: '0 2px 20px -4px rgba(14,165,233,0.15), inset 0 1px 0 rgba(255,255,255,0.8)' }}>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-blue-900 text-base mb-1 leading-snug">{name}</h3>
        <p className="text-xs text-blue-700/70 line-clamp-2 mb-2.5 leading-relaxed">{desc}</p>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold text-blue-700" style={{ background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.22)' }}>{priceLabel}</span>
      </div>
      <button onClick={() => onAdd(item)} className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 font-bold ${isAdding ? 'bg-emerald-500 text-white scale-110' : 'text-blue-700 bg-[rgba(37,99,235,0.1)] border border-[rgba(37,99,235,0.25)]'}`}>
        {isAdding ? <CheckCircle size={18} /> : <Plus size={18} />}
      </button>
    </div>
  );

  if (serviceType === 'SPA') return (
    <div className="relative flex justify-between items-start gap-3 overflow-hidden rounded-2xl px-4 py-4" style={{ background: 'linear-gradient(135deg, #faf9f7 0%, #f5f2ee 100%)', border: '1px solid rgba(180,160,130,0.25)', boxShadow: '0 2px 16px -4px rgba(30,50,40,0.08)' }}>
      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-stone-800 text-base mb-1 leading-snug tracking-wide" style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}>{name}</h3>
        <p className="text-xs text-stone-500 line-clamp-2 mb-2.5 leading-relaxed">{desc}</p>
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold text-purple-700" style={{ background: 'rgba(109,40,217,0.07)', border: '1px solid rgba(109,40,217,0.18)' }}>{priceLabel}</span>
      </div>
      <button onClick={() => onAdd(item)} className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 ${isAdding ? 'bg-emerald-500 text-white scale-110' : 'text-purple-700 bg-[rgba(109,40,217,0.08)] border border-[rgba(109,40,217,0.18)]'}`}>
        {isAdding ? <CheckCircle size={18} /> : <Plus size={18} />}
      </button>
    </div>
  );

  // BUTLER / fallback
  return (
    <div className="bg-white/95 p-4 rounded-2xl shadow-lg border-2 border-gray-100/60 flex justify-between items-start gap-3" style={{ boxShadow: '0 4px 20px -5px rgba(0,0,0,0.1)' }}>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-gray-900 text-base mb-1.5 leading-snug">{name}</h3>
        <p className="text-sm text-gray-500 line-clamp-2 mb-2 leading-relaxed">{desc}</p>
        <div className="inline-flex items-center px-3 py-1 rounded-full font-bold text-sm bg-gray-100 text-gray-700 border border-gray-200">{priceLabel}</div>
      </div>
      <button onClick={() => onAdd(item)} className={`flex-shrink-0 p-3 rounded-xl transition-all duration-300 ${isAdding ? 'bg-emerald-500 text-white scale-110 shadow-lg' : 'bg-gray-100 text-gray-700 border-2 border-gray-200 shadow-sm'}`}>
        {isAdding ? <CheckCircle size={20} /> : <Plus size={20} />}
      </button>
    </div>
  );
};
