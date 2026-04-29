// Extracted from components/ServiceBooking.tsx — filter/sort controls bar.
import React from 'react';
import { Filter, ArrowUpDown } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';

export type PriceFilter = 'ALL' | 'UNDER_100K' | '100K_300K' | '300K_500K' | 'OVER_500K';
export type DietaryFilter = 'ALL' | 'VEGETARIAN' | 'VEGAN';
export type DurationFilter = 'ALL' | '15_MIN' | '30_MIN' | '1_HOUR' | '2_HOURS' | '4_HOURS';
export type SortBy = 'NAME' | 'PRICE_LOW' | 'PRICE_HIGH';

interface ServiceFiltersProps {
  serviceType: string;
  priceFilter: PriceFilter;
  dietaryFilter: DietaryFilter;
  durationFilter: DurationFilter;
  sortBy: SortBy;
  onPriceChange: (v: PriceFilter) => void;
  onDietaryChange: (v: DietaryFilter) => void;
  onDurationChange: (v: DurationFilter) => void;
  onSortChange: (v: SortBy) => void;
}

const sel = 'flex-1 min-w-0 text-xs font-semibold bg-white text-gray-700 border-2 border-gray-200 rounded-lg px-2 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent';

export const ServiceFilters: React.FC<ServiceFiltersProps> = ({ serviceType, priceFilter, dietaryFilter, durationFilter, sortBy, onPriceChange, onDietaryChange, onDurationChange, onSortChange }) => {
  const { t } = useTranslation();
  const hasExtraFilter = serviceType === 'DINING' || serviceType === 'POOL';
  return (
    <div className="flex flex-wrap items-center gap-2 overflow-x-hidden">
      {serviceType === 'DINING' && (
        <div className="flex items-center gap-1.5 flex-1 min-w-0 basis-[calc(50%-4px)]">
          <Filter className="w-4 h-4 text-gray-500 flex-shrink-0" />
          <select value={dietaryFilter} onChange={e => onDietaryChange(e.target.value as DietaryFilter)} className={sel}>
            <option value="ALL">{t('filter_all_dietary')}</option>
            <option value="VEGETARIAN">{t('filter_vegetarian')}</option>
            <option value="VEGAN">{t('filter_vegan')}</option>
          </select>
        </div>
      )}
      {serviceType === 'POOL' && (
        <div className="flex items-center gap-1.5 flex-1 min-w-0 basis-[calc(50%-4px)]">
          <Filter className="w-4 h-4 text-gray-500 flex-shrink-0" />
          <select value={durationFilter} onChange={e => onDurationChange(e.target.value as DurationFilter)} className={sel}>
            <option value="ALL">{t('filter_all_duration')}</option>
            <option value="15_MIN">{t('filter_duration_15min')}</option>
            <option value="30_MIN">{t('filter_duration_30min')}</option>
            <option value="1_HOUR">{t('filter_duration_1hour')}</option>
            <option value="2_HOURS">{t('filter_duration_2hours')}</option>
            <option value="4_HOURS">{t('filter_duration_4hours')}</option>
          </select>
        </div>
      )}
      <div className="flex items-center gap-1.5 flex-1 min-w-0 basis-[calc(50%-4px)]">
        <Filter className="w-4 h-4 text-gray-500 flex-shrink-0" />
        <select value={priceFilter} onChange={e => onPriceChange(e.target.value as PriceFilter)} className={sel}>
          <option value="ALL">{t('filter_all_prices')}</option>
          <option value="UNDER_100K">{t('filter_price_under_100k')}</option>
          <option value="100K_300K">{t('filter_price_100k_300k')}</option>
          <option value="300K_500K">{t('filter_price_300k_500k')}</option>
          <option value="OVER_500K">{t('filter_price_over_500k')}</option>
        </select>
      </div>
      <div className={`flex items-center gap-1.5 flex-1 min-w-0 ${hasExtraFilter ? 'basis-full' : 'basis-[calc(50%-4px)]'}`}>
        <ArrowUpDown className="w-4 h-4 text-gray-500 flex-shrink-0" />
        <select value={sortBy} onChange={e => onSortChange(e.target.value as SortBy)} className={sel}>
          <option value="NAME">{t('sort_name_az')}</option>
          <option value="PRICE_LOW">{t('sort_price_low_high')}</option>
          <option value="PRICE_HIGH">{t('sort_price_high_low')}</option>
        </select>
      </div>
    </div>
  );
};
