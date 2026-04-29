// Extracted from components/ServiceBooking.tsx — filtered item grid + empty state.
import React from 'react';
import { ShoppingBag } from 'lucide-react';
import type { MenuItem } from '../types';
import { MenuItemCard } from './MenuItemCard';
import { useTranslation } from '../../../../contexts/LanguageContext';

interface MenuItemListProps {
  items: MenuItem[];
  serviceType: string;
  addingItemId: string | null;
  hasActiveFilters: boolean;
  onAdd: (item: MenuItem) => void;
}

export const MenuItemList: React.FC<MenuItemListProps> = ({ items, serviceType, addingItemId, hasActiveFilters, onAdd }) => {
  const { t } = useTranslation();
  if (items.length === 0) return (
    <div className="text-center py-8 sm:py-12 px-4">
      <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gray-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
        <ShoppingBag className="w-7 h-7 sm:w-8 sm:h-8 text-gray-400" />
      </div>
      <p className="text-gray-500 font-medium text-sm sm:text-base">
        {hasActiveFilters ? t('no_items_found') : t('no_items_available')}
      </p>
      <p className="text-gray-400 text-xs sm:text-sm mt-1">
        {hasActiveFilters ? t('try_adjust_filters') : t('no_items_category')}
      </p>
    </div>
  );
  return (
    <div className="grid gap-3">
      {items.map(item => (
        <MenuItemCard key={item.id} item={item} serviceType={serviceType} addingItemId={addingItemId} onAdd={onAdd} />
      ))}
    </div>
  );
};
