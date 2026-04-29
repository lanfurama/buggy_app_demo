// Extracted from components/ServiceBooking.tsx — search input + suggestions dropdown.
import React from 'react';
import { Search, X, Clock } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';

interface ServiceSearchBarProps {
  serviceType: string;
  searchQuery: string;
  suggestions: string[];
  history: string[];
  showSuggestions: boolean;
  searchInputRef: React.RefObject<HTMLInputElement>;
  suggestionsRef: React.RefObject<HTMLDivElement>;
  onQueryChange: (value: string) => void;
  onSuggestionClick: (s: string) => void;
  onSearchSubmit: () => void;
  onClearQuery: () => void;
  onClearHistory: () => void;
}

export const ServiceSearchBar: React.FC<ServiceSearchBarProps> = ({ serviceType, searchQuery, suggestions, history, showSuggestions, searchInputRef, suggestionsRef, onQueryChange, onSuggestionClick, onSearchSubmit, onClearQuery, onClearHistory }) => {
  const { t } = useTranslation();
  const placeholder = serviceType === 'DINING' ? t('search_food') : serviceType === 'SPA' ? t('search_spa') : serviceType === 'POOL' ? t('search_drinks') : t('search_requests');
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 z-10" />
      <input
        ref={searchInputRef}
        type="text"
        placeholder={placeholder}
        value={searchQuery}
        onChange={e => onQueryChange(e.target.value)}
        onFocus={() => onQueryChange(searchQuery)}
        onKeyDown={e => { if (e.key === 'Enter') onSearchSubmit(); }}
        className="w-full pl-10 pr-10 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:border-transparent"
      />
      {searchQuery && (
        <button onClick={onClearQuery} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
          <X size={16} />
        </button>
      )}
      {showSuggestions && suggestions.length > 0 && (
        <div ref={suggestionsRef} className="absolute top-full left-0 right-0 mt-1 bg-white border-2 border-gray-200 rounded-xl shadow-xl z-50 max-h-60 overflow-y-auto">
          {suggestions.map((s, idx) => (
            <button key={idx} onClick={() => onSuggestionClick(s)} className="w-full px-4 py-2.5 text-left text-sm text-gray-700 flex items-center gap-2 border-b border-gray-100 last:border-b-0">
              <Clock size={14} className="text-gray-400 flex-shrink-0" />
              <span className="flex-1 truncate">{s}</span>
            </button>
          ))}
          {history.length > 0 && (
            <div className="px-4 py-2 border-t border-gray-200">
              <button onClick={onClearHistory} className="text-xs text-gray-500">{t('clear_history')}</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
