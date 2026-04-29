import React from 'react';
import { Search, X } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';
import type { DriverHistoryFilter } from './utils/rideFilters';

export interface DriverHistoryToolbarProps {
    filter: DriverHistoryFilter;
    onFilterChange: (f: DriverHistoryFilter) => void;
    counts: { all: number; walkin: number; room: number; merged: number };
    matchCount: number;
    scopeAfterFilterCount: number;
    totalHistoryCount: number;
    searchQuery: string;
    onSearchChange: (value: string) => void;
}

export const DriverHistoryToolbar: React.FC<DriverHistoryToolbarProps> = ({
    filter,
    onFilterChange,
    counts,
    matchCount,
    scopeAfterFilterCount,
    totalHistoryCount,
    searchQuery,
    onSearchChange,
}) => {
    const { t } = useTranslation();
    const q = searchQuery.trim();

    let summary: string;
    if (q) {
        summary = t('driver_history_search_summary')
            .replace('{match}', String(matchCount))
            .replace('{scope}', String(scopeAfterFilterCount));
    } else if (filter === 'all') {
        summary = t('driver_history_trips_total').replace('{count}', String(totalHistoryCount));
    } else {
        summary = t('driver_history_showing')
            .replace('{filtered}', String(scopeAfterFilterCount))
            .replace('{total}', String(totalHistoryCount));
    }

    const chips: { id: DriverHistoryFilter; labelKey: string; n: number }[] = [
        { id: 'all', labelKey: 'driver_history_filter_all', n: counts.all },
        { id: 'walkin', labelKey: 'driver_history_filter_walkin', n: counts.walkin },
        { id: 'room', labelKey: 'driver_history_filter_room', n: counts.room },
        { id: 'merged', labelKey: 'driver_history_filter_merged', n: counts.merged },
    ];

    const searchInputId = 'driver-history-search';

    return (
        <div className="sticky top-0 z-10 -mx-3 px-3 pt-2 pb-3 mb-1 bg-[#fefce8]/95 backdrop-blur-md border-b border-black/5">
            <p className="font-barlow text-[13px] font-semibold text-[#0a0a0a] mb-2.5 tabular-nums tracking-tight">
                {summary}
            </p>

            <div className="relative mb-2.5">
                <label htmlFor={searchInputId} className="sr-only">
                    {t('driver_history_search_aria')}
                </label>
                <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" strokeWidth={2.25} />
                <input
                    id={searchInputId}
                    type="search"
                    value={searchQuery}
                    onChange={e => onSearchChange(e.target.value)}
                    placeholder={t('driver_history_search_placeholder')}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="search"
                    className="w-full min-h-[44px] rounded-full border border-black/5 bg-white pl-10 pr-10 font-barlow text-[14px] text-[#0a0a0a] placeholder:text-gray-400 shadow-[0_4px_12px_rgba(0,0,0,0.04)] focus:border-[#0a0a0a] focus:ring-2 focus:ring-[#0a0a0a]/10 outline-none transition-colors"
                />
                {searchQuery.length > 0 && (
                    <button
                        type="button"
                        onClick={() => onSearchChange('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 touch-manipulation"
                        aria-label={t('driver_history_search_clear_aria')}
                    >
                        <X size={14} strokeWidth={2.5} />
                    </button>
                )}
            </div>

            <div
                className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide snap-x snap-mandatory"
                role="tablist"
                aria-label={t('driver_history_filter_aria')}
            >
                {chips.map(({ id, labelKey, n }) => {
                    const active = filter === id;
                    const disabled = id !== 'all' && n === 0;
                    return (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            disabled={disabled}
                            onClick={() => onFilterChange(id)}
                            className={[
                                'shrink-0 snap-start min-h-[40px] px-4 rounded-full font-barlow text-[12px] font-semibold transition-all border touch-manipulation tracking-tight',
                                active
                                    ? 'bg-[#0a0a0a] text-white border-[#0a0a0a] shadow-sm'
                                    : 'bg-white text-gray-700 border-black/5 hover:bg-gray-50 active:scale-[0.98]',
                                disabled ? 'opacity-40 cursor-not-allowed' : '',
                            ].join(' ')}
                        >
                            <span>{t(labelKey)}</span>
                            <span className="tabular-nums opacity-70 ml-1">({n})</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};
