// Extracted from components/ServiceBooking.tsx — cart summary bar + place order button.
import React, { useState } from 'react';
import { ShoppingBag, ChevronUp, ChevronDown, Minus, Plus, Trash2 } from 'lucide-react';
import type { CartItem } from '../hooks/useServiceCart';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { getLocalizedValue } from '../../../../utils/i18nUtils';

interface ServiceCartProps {
  serviceType: string;
  cartItems: CartItem[];
  totalPrice: number;
  totalCount: number;
  isSubmitting: boolean;
  onSubmit: () => void;
  onAdd: (item: CartItem['item']) => void;
  onRemove: (id: string) => void;
}

const bgByType: Record<string, string> = {
  DINING: 'linear-gradient(to top, #fff7ed, #fffbf5)',
  SPA: 'linear-gradient(to top, #faf5ff, #fdf4ff)',
  POOL: 'linear-gradient(to top, rgba(219,234,254,0.95), rgba(255,255,255,0.98))',
};
const borderByType: Record<string, string> = {
  DINING: '1px solid rgba(234,88,12,0.15)',
  SPA: '1px solid rgba(147,51,234,0.18)',
  POOL: '1px solid rgba(59,130,246,0.3)',
};
const shadowByType: Record<string, string> = {
  DINING: '0 -8px 30px -8px rgba(194,65,12,0.1)',
  SPA: '0 -8px 30px -8px rgba(109,40,217,0.1)',
  POOL: '0 -8px 30px -8px rgba(37,99,235,0.1)',
};
const btnGradientByType: Record<string, string> = {
  DINING: 'from-orange-500 to-red-500',
  SPA: 'from-purple-500 to-pink-500',
  POOL: 'from-blue-500 to-cyan-500',
  BUTLER: 'from-slate-500 to-gray-600',
};

export const ServiceCart: React.FC<ServiceCartProps> = ({ serviceType, cartItems, totalPrice, totalCount, isSubmitting, onSubmit, onAdd, onRemove }) => {
  const { t, language } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  if (cartItems.length === 0) return null;

  return (
    <div className="flex-shrink-0 shadow-2xl z-30 w-full" style={{ background: bgByType[serviceType] || 'rgba(255,255,255,0.95)', borderTop: borderByType[serviceType] || '2px solid rgba(229,231,235,0.6)', boxShadow: shadowByType[serviceType] || '0 -10px 40px -10px rgba(0,0,0,0.2)', paddingBottom: 'max(0.5rem, calc(0.5rem + env(safe-area-inset-bottom)))' }}>
      {/* Toggle header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex justify-between items-center px-4 py-2.5"
      >
        <span className="text-gray-700 font-semibold text-sm flex items-center gap-1.5">
          <ShoppingBag className="w-4 h-4" />
          {totalCount} {t('items')}
          {expanded ? <ChevronDown className="w-3.5 h-3.5 text-gray-400" /> : <ChevronUp className="w-3.5 h-3.5 text-gray-400" />}
        </span>
        <div className="flex items-baseline gap-1">
          <span className="text-xl font-black text-gray-800">{totalPrice.toLocaleString('vi-VN')}</span>
          <span className="text-xs text-gray-500">VND</span>
        </div>
      </button>

      {/* Cart items detail */}
      {expanded && (
        <div className="max-h-48 overflow-y-auto px-4 pb-2 space-y-1.5 border-t border-gray-200/50">
          {cartItems.map(({ item, quantity }) => {
            const name = getLocalizedValue(item, 'name', language);
            return (
              <div key={item.id} className="flex items-center justify-between py-1.5 gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-800 font-medium truncate">{name}</p>
                  <p className="text-xs text-gray-500">{item.price.toLocaleString('vi-VN')} VND</p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {quantity === 1 ? (
                    <button onClick={() => onRemove(item.id)} className="w-9 h-9 rounded-full flex items-center justify-center bg-red-50 text-red-500 border border-red-200">
                      <Trash2 size={15} />
                    </button>
                  ) : (
                    <button onClick={() => onRemove(item.id)} className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 text-gray-600 border border-gray-200">
                      <Minus size={15} />
                    </button>
                  )}
                  <span className="text-sm font-bold text-gray-800 w-5 text-center">{quantity}</span>
                  <button onClick={() => onAdd(item)} className="w-9 h-9 rounded-full flex items-center justify-center bg-gray-100 text-gray-600 border border-gray-200">
                    <Plus size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Place order button */}
      <div className="px-4 pt-1 pb-1">
        <button onClick={onSubmit} disabled={isSubmitting} className={`relative w-full py-3.5 rounded-2xl font-bold text-base text-white shadow-2xl overflow-hidden bg-gradient-to-r ${btnGradientByType[serviceType] || 'from-emerald-500 to-teal-500'} disabled:opacity-60 disabled:cursor-not-allowed`}>
          <span className="relative z-10 flex items-center justify-center gap-2">
            {isSubmitting ? (
              <><svg className="animate-spin w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>{t('placing_order')}</>
            ) : (
              <><ShoppingBag className="w-5 h-5" />{t('place_order')}</>
            )}
          </span>
        </button>
      </div>
    </div>
  );
};
