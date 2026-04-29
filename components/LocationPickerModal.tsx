import React, { useState, useMemo, useRef, useCallback } from 'react';
import { MapPin, Search, Building2, Waves, Utensils, X, ChevronLeft, Check } from 'lucide-react';
import { Location } from '../types';
import { useTranslation } from '../contexts/LanguageContext';
import { getLocalizedField } from '../utils/i18nUtils';

type FilterType = 'ALL' | 'VILLA' | 'FACILITY' | 'RESTAURANT';

interface LocationPickerModalProps {
  isOpen: boolean;
  title: string;
  locations: Location[];
  selectedLocation: string;
  excludeLocation?: string;
  onSelect: (location: string) => void;
  onClose: () => void;
  onValidationError?: (message: string) => void;
  themeColor?: 'blue' | 'emerald';
}

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  isOpen,
  title,
  locations,
  selectedLocation,
  excludeLocation,
  onSelect,
  onClose,
  onValidationError,
  themeColor = 'blue'
}) => {
  const { t, language } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterType>('ALL');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isBlueTheme = themeColor === 'blue';

  const filteredLocations = useMemo(() => {
    let results = locations.slice();
    
    if (filterType !== 'ALL') {
      results = results.filter(loc => loc.type === filterType);
    }
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      results = results.filter(loc => 
        loc.name.toLowerCase().includes(query) || 
        (loc.id && loc.id.toLowerCase().includes(query))
      );
    }

    return results.sort((a, b) => a.name.localeCompare(b.name));
  }, [locations, searchQuery, filterType]);

  const handleSelect = useCallback((loc: Location) => {
    if (excludeLocation && loc.name === excludeLocation) {
      onValidationError?.(t('pickup_destination_same_error'));
      return;
    }
    onSelect(loc.name);
    setSearchQuery('');
    onClose();
  }, [excludeLocation, onSelect, onClose, onValidationError, t]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] bg-white flex flex-col h-[100dvh] overflow-hidden animate-in slide-in-from-bottom duration-300">
      {/* Mobile Header */}
      <div 
        className={`flex-shrink-0 px-3 py-2 flex items-center border-b border-gray-100 ${isBlueTheme ? 'bg-blue-600' : 'bg-emerald-600'} text-white shadow-sm`}
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.5rem)' }}
      >
        <button 
          onClick={onClose}
          className="p-2 -ml-2 hover:bg-white/10 rounded-full transition-colors"
        >
          <ChevronLeft size={24} />
        </button>
        <h3 className="flex-1 text-center font-bold text-lg tracking-tight px-2 truncate">
          {title}
        </h3>
        <button 
          onClick={onClose}
          className="p-2 -mr-2 hover:bg-white/10 rounded-full transition-colors"
        >
          <X size={24} />
        </button>
      </div>

      {/* Search & Filters Area - Compact */}
      <div className="flex-shrink-0 bg-white shadow-sm z-10 p-3 space-y-3">
        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder={t('search_location')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-9 py-2.5 bg-gray-50 border-none rounded-xl text-sm font-medium placeholder:text-gray-400 focus:ring-2 focus:ring-emerald-500/20 focus:bg-white transition-all"
            autoFocus
          />
          {searchQuery && (
            <button 
              onClick={() => { setSearchQuery(''); searchInputRef.current?.focus(); }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 bg-gray-200/50 rounded-full"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter Chips - Compact */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar -mx-0.5 px-0.5">
          {[
            { id: 'ALL', label: t('filter_all'), icon: null },
            { id: 'VILLA', label: t('filter_villas'), icon: Building2 },
            { id: 'FACILITY', label: t('filter_facilities'), icon: Waves },
            { id: 'RESTAURANT', label: t('filter_restaurants'), icon: Utensils },
          ].map((filter) => (
            <button
              key={filter.id}
              onClick={() => setFilterType(filter.id as FilterType)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all border ${
                filterType === filter.id 
                  ? `${isBlueTheme ? 'bg-blue-600 border-blue-600 text-white shadow-md' : 'bg-emerald-600 border-emerald-600 text-white shadow-md'}` 
                  : 'bg-white border-gray-200 text-gray-600'
              }`}
            >
              {filter.icon && <filter.icon size={12} />}
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {/* Locations List - Compact with High Bottom Padding for Mobile Viewport/Keyboard */}
      <div 
        className="flex-1 overflow-y-auto bg-gray-50/50 px-3 pt-2"
        style={{ 
          paddingBottom: 'calc(12rem + env(safe-area-inset-bottom))' 
        }}
      >
        {filteredLocations.length > 0 ? (
          <div className="space-y-1.5">
            {filteredLocations.map((loc) => {
              const isExcluded = excludeLocation && loc.name === excludeLocation;
              const isSelected = selectedLocation === loc.name;
              
              const Icon = loc.type === 'VILLA' ? Building2 : 
                           loc.type === 'RESTAURANT' ? Utensils : 
                           loc.type === 'FACILITY' ? Waves : MapPin;

              return (
                <button
                  key={loc.id || loc.name}
                  onClick={() => handleSelect(loc)}
                  disabled={isExcluded}
                  className={`w-full flex items-center p-2.5 rounded-xl border transition-all active:scale-[0.99] text-left ${
                    isSelected
                      ? `${isBlueTheme ? 'bg-blue-50 border-blue-200' : 'bg-emerald-50 border-emerald-200'}`
                      : isExcluded
                      ? 'bg-gray-100 border-gray-100 opacity-50 grayscale'
                      : 'bg-white border-white shadow-sm active:bg-gray-50'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                    isSelected 
                      ? `${isBlueTheme ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white'}` 
                      : 'bg-gray-100 text-gray-400'
                  }`}>
                    <Icon size={20} />
                  </div>
                  
                  <div className="ml-3 flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className={`text-sm font-bold truncate ${isSelected ? (isBlueTheme ? 'text-blue-900' : 'text-emerald-900') : 'text-gray-900'}`}>
                        {getLocalizedField(loc.name, language)}
                      </span>
                      {isSelected && (
                        <Check size={16} className={isBlueTheme ? 'text-blue-600' : 'text-emerald-600'} />
                      )}
                    </div>
                    <div className="text-[10px] text-gray-500 mt-0.5 font-bold uppercase tracking-wider opacity-70">
                      {loc.type || 'Location'}
                    </div>
                  </div>
                  
                  {isExcluded && (
                    <span className="text-[8px] font-black text-red-500 bg-red-50 px-1.5 py-0.5 rounded uppercase ml-2 border border-red-100">
                      {t('pickup_point')}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center px-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-gray-300" />
            </div>
            <h4 className="text-gray-900 font-bold text-base">{t('no_locations_found')}</h4>
            <p className="text-gray-500 text-xs mt-1">
              Try adjusting your search or filters.
            </p>
            <button 
              onClick={() => { setSearchQuery(''); setFilterType('ALL'); }}
              className={`mt-6 px-6 py-2 rounded-xl font-bold text-sm ${isBlueTheme ? 'bg-blue-600 text-white' : 'bg-emerald-600 text-white'}`}
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
