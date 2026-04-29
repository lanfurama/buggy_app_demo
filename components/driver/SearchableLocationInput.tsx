import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, MapPin, LocateFixed, X, Navigation } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import { useBuggyLocation } from '../../hooks/useBuggyLocation';
import type { Location as ResortLocation } from '../../types';

interface Location {
  id?: string;
  name: string;
  lat?: number;
  lng?: number;
}

interface SearchableLocationInputProps {
  value: string;
  onChange: (value: string) => void;
  locations: Location[];
  placeholder: string;
  disabled?: boolean;
  includeCurrentLocation?: boolean;
  currentLocationLabel?: string;
  icon?: React.ReactNode;
  autoFocus?: boolean;
  /** When true and resort locations include coordinates, resolve GPS and show the closest location at the top of the list. */
  suggestNearestFromGps?: boolean;
}

/** Check if viewport is narrow (mobile). */
function isMobileViewport() {
  return typeof window !== 'undefined' && window.innerWidth < 768;
}

const SearchableLocationInput: React.FC<SearchableLocationInputProps> = ({
  value,
  onChange,
  locations,
  placeholder,
  disabled,
  includeCurrentLocation,
  currentLocationLabel,
  icon,
  autoFocus,
  suggestNearestFromGps = false,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fsInputRef = useRef<HTMLInputElement>(null);

  const hasCoords = useMemo(
    () =>
      locations.some(
        (l) =>
          typeof l.lat === 'number' &&
          typeof l.lng === 'number' &&
          !Number.isNaN(l.lat) &&
          !Number.isNaN(l.lng),
      ),
    [locations],
  );

  const { detectedLocation, isDetecting: isGpsDetecting } = useBuggyLocation(
    locations as ResortLocation[],
    Boolean(suggestNearestFromGps && hasCoords),
    { maxDistanceMeters: Number.POSITIVE_INFINITY },
  );

  const displayValue = value || '';

  const filtered = useMemo(() => {
    let base = query.trim()
      ? locations.filter((loc) => loc.name.toLowerCase().includes(query.toLowerCase()))
      : locations;
    if (suggestNearestFromGps && detectedLocation) {
      const dName = detectedLocation.name.toLowerCase().trim();
      base = base.filter((loc) => loc.name.toLowerCase().trim() !== dName);
    }
    return base;
  }, [locations, query, suggestNearestFromGps, detectedLocation]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, []);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      setTimeout(() => {
        inputRef.current?.click();
      }, 300);
    }
  }, [autoFocus]);

  // Auto-focus search input when fullscreen opens
  useEffect(() => {
    if (fullscreen && fsInputRef.current) {
      setTimeout(() => fsInputRef.current?.focus(), 100);
    }
  }, [fullscreen]);

  // Prevent body scroll when fullscreen is open
  useEffect(() => {
    if (fullscreen) {
      document.body.style.overflow = 'hidden';
      return () => { document.body.style.overflow = ''; };
    }
  }, [fullscreen]);

  const handleSelect = (loc: string) => {
    onChange(loc);
    setQuery('');
    setOpen(false);
    setFullscreen(false);
  };

  const handleInputClick = () => {
    if (disabled) return;
    if (isMobileViewport()) {
      setQuery('');
      setFullscreen(true);
    } else {
      setOpen(true);
      setQuery('');
    }
  };

  /* ── Location list items (shared between dropdown & fullscreen) ── */
  const renderLocationList = (isFull: boolean) => {
    const itemClass = isFull
      ? 'w-full text-left px-4 py-3.5 text-base flex items-center gap-3 active:bg-gray-50 text-gray-800 border-b border-gray-100'
      : 'w-full text-left px-3 py-3 text-sm flex items-center gap-2 hover:bg-gray-50 text-gray-800';

    return (
      <>
        {includeCurrentLocation &&
          (!query || (currentLocationLabel || t('driver_current_location')).toLowerCase().includes(query.toLowerCase())) && (
            <button
              type="button"
              onClick={() => handleSelect(t('driver_current_location'))}
              className={`${isFull ? 'w-full text-left px-4 py-3.5 text-base flex items-center gap-3 active:bg-emerald-50 text-emerald-700 font-medium border-b border-gray-100' : 'w-full text-left px-3 py-3 text-sm flex items-center gap-2 hover:bg-emerald-50 text-emerald-700 font-medium border-b border-gray-100'}`}
            >
              <LocateFixed size={isFull ? 18 : 14} className="flex-shrink-0" />
              {currentLocationLabel || t('driver_current_location')}
            </button>
          )}
        {suggestNearestFromGps &&
          hasCoords &&
          detectedLocation &&
          (!query.trim() ||
            detectedLocation.name.toLowerCase().includes(query.toLowerCase())) && (
            <button
              type="button"
              onClick={() => handleSelect(detectedLocation.name)}
              className={
                isFull
                  ? 'w-full text-left px-4 py-3.5 text-base flex items-center gap-3 active:bg-sky-50 text-sky-800 font-medium border-b border-gray-100'
                  : 'w-full text-left px-3 py-3 text-sm flex items-center gap-2 hover:bg-sky-50 text-sky-800 font-medium border-b border-gray-100'
              }
            >
              <Navigation size={isFull ? 18 : 14} className="flex-shrink-0" />
              <span className="flex flex-col items-start min-w-0">
                <span className="text-[10px] uppercase tracking-wide text-sky-600/90 font-bold leading-tight">
                  {t('driver_nearest_from_gps')}
                </span>
                <span className="truncate w-full">{detectedLocation.name}</span>
              </span>
            </button>
          )}
        {suggestNearestFromGps && hasCoords && isGpsDetecting && !detectedLocation && !query.trim() && (
          <div
            className={
              isFull
                ? 'px-4 py-3 text-sm text-gray-500 border-b border-gray-100'
                : 'px-3 py-2 text-xs text-gray-500 border-b border-gray-100'
            }
          >
            {t('driver_nearest_from_gps_loading')}
          </div>
        )}
        {filtered.length > 0 ? (
          filtered.map((loc) => (
            <button
              type="button"
              key={loc.id ?? loc.name}
              onClick={() => handleSelect(loc.name)}
              className={itemClass}
            >
              <MapPin size={isFull ? 18 : 14} className="text-gray-400 flex-shrink-0" />
              {loc.name}
            </button>
          ))
        ) : (
          <div className={`${isFull ? 'px-4 py-6 text-base' : 'px-3 py-3 text-sm'} text-gray-400 text-center`}>
            {t('no_locations_found')}
          </div>
        )}
      </>
    );
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger input */}
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
          {open ? <Search size={16} /> : icon}
        </div>
        <input
          ref={inputRef}
          type="text"
          value={open ? query : displayValue}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          onClick={handleInputClick}
          placeholder={open ? t('search_placeholder') : placeholder}
          disabled={disabled}
          readOnly={!open}
          className="w-full bg-gray-50 border-2 border-gray-200 rounded-xl pl-9 pr-3 py-3 text-gray-900 text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none min-h-[48px] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          autoComplete="off"
        />
      </div>

      {/* Desktop dropdown */}
      {open && !fullscreen && (
        <div className="absolute z-50 mt-1 w-full bg-white border-2 border-gray-200 rounded-xl shadow-xl max-h-44 overflow-y-auto">
          {renderLocationList(false)}
        </div>
      )}

      {/* Mobile fullscreen picker */}
      {fullscreen && (
        <div className="fixed inset-0 z-[60] bg-white flex flex-col">
          {/* Header */}
          <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-200 bg-gray-50">
            <Search size={18} className="text-gray-400 shrink-0" />
            <input
              ref={fsInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('search_location_placeholder')}
              className="flex-1 bg-transparent text-base outline-none py-2 text-gray-900 placeholder-gray-400"
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => { setFullscreen(false); setQuery(''); }}
              className="p-2 -mr-1 text-gray-500 active:bg-gray-200 rounded-lg touch-manipulation"
            >
              <X size={22} />
            </button>
          </div>

          {/* Location list */}
          <div className="flex-1 overflow-y-auto overscroll-contain">
            {renderLocationList(true)}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableLocationInput;
