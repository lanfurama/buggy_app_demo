// Extracted from components/ServiceBooking.tsx — search, suggestions, history.
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { fuzzyMatch, getSearchSuggestions, saveSearchHistory, getSearchHistory, clearSearchHistory } from '../../../../utils/fuzzySearch';
import type { MenuItem } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { getLocalizedValue } from '../../../../utils/i18nUtils';

export const useServiceSearch = (serviceType: string, items: MenuItem[]) => {
  const { language } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setHistory(getSearchHistory(serviceType)); }, [serviceType]);

  const popularSearches = useMemo(() => {
    if (serviceType === 'DINING') return language === 'vi' || language === 'Vietnamese'
      ? ['Phở', 'Bún bò', 'Gà nướng', 'Salad', 'Pizza']
      : ['Pho', 'Beef noodle', 'Grilled chicken', 'Salad', 'Pizza'];
    if (serviceType === 'SPA') return ['Massage', 'Facial', 'Body treatment', 'Relaxation', 'Aromatherapy'];
    if (serviceType === 'POOL') return language === 'vi' || language === 'Vietnamese'
      ? ['Cocktail', 'Nước ép', 'Bia', 'Nước dừa', 'Smoothie']
      : ['Cocktail', 'Juice', 'Beer', 'Coconut water', 'Smoothie'];
    return [];
  }, [serviceType, language]);

  const suggestions = useMemo(() => getSearchSuggestions(searchQuery, history, popularSearches, 5), [searchQuery, history, popularSearches]);

  const handleQueryChange = useCallback((value: string) => {
    setSearchQuery(value);
    setShowSuggestions(true);
  }, []);

  const handleSuggestionClick = useCallback((s: string) => {
    setSearchQuery(s);
    setShowSuggestions(false);
    saveSearchHistory(s, serviceType);
    setHistory(getSearchHistory(serviceType));
    searchInputRef.current?.focus();
  }, [serviceType]);

  const handleSearchSubmit = useCallback(() => {
    if (searchQuery.trim()) {
      saveSearchHistory(searchQuery.trim(), serviceType);
      setHistory(getSearchHistory(serviceType));
      setShowSuggestions(false);
    }
  }, [searchQuery, serviceType]);

  const handleClearHistory = useCallback(() => {
    clearSearchHistory(serviceType);
    setHistory([]);
    setShowSuggestions(false);
  }, [serviceType]);

  const filteredItems = useMemo(() => {
    if (!searchQuery) return items;
    return items.filter(item => {
      const name = getLocalizedValue(item, 'name', language);
      const desc = getLocalizedValue(item, 'description', language);
      return name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
        fuzzyMatch(searchQuery, name) || fuzzyMatch(searchQuery, desc);
    });
  }, [items, searchQuery, language]);

  return { searchQuery, setSearchQuery, showSuggestions, setShowSuggestions, suggestions, history, searchInputRef, handleQueryChange, handleSuggestionClick, handleSearchSubmit, handleClearHistory, filteredItems };
};
