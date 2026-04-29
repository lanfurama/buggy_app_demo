import React from 'react';
import { Search, X, RefreshCw, Plus } from 'lucide-react';
import { useTranslation } from '../../../../../contexts/LanguageContext';
import { LocationFilterType } from '../types';

interface LocationFiltersProps {
    search: string;
    onSearchChange: (val: string) => void;
    filter: LocationFilterType;
    onFilterChange: (filter: LocationFilterType) => void;
    onRefresh: () => void;
    isRefreshing: boolean;
    onAddClick: () => void;
    totalCount: number;
    facilityCount: number;
    villaCount: number;
}

export const LocationFilters: React.FC<LocationFiltersProps> = ({
    search, onSearchChange, filter, onFilterChange, onRefresh, isRefreshing, onAddClick,
    totalCount, facilityCount, villaCount
}) => {
    const { t } = useTranslation();

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex-1 w-full lg:w-auto min-w-[250px]">
                    <div className="relative">
                        <Search size={18} className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder={t('admin_search_locations')}
                            className="w-full pl-12 pr-10 py-3 text-sm border-2 border-gray-200 rounded-xl focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/20 bg-white/80 placeholder-gray-400"
                        />
                        {search && (
                            <button
                                onClick={() => onSearchChange('')}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 p-1 rounded-lg"
                            >
                                <X size={16} />
                            </button>
                        )}
                    </div>
                </div>
                <div className="flex flex-wrap gap-2 bg-gray-50/80 rounded-xl p-1.5 border border-gray-200">
                    <button
                        onClick={() => onFilterChange('ALL')}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 ${filter === 'ALL' ? 'bg-white text-gray-900 shadow-md border border-gray-200' : 'text-gray-600 bg-gray-50'}`}
                    >
                        <span>{t('admin_filter_all')}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${filter === 'ALL' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-600'}`}>
                            {totalCount}
                        </span>
                    </button>
                    <button
                        onClick={() => onFilterChange('FACILITY')}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 ${filter === 'FACILITY' ? 'bg-blue-50 text-blue-900 shadow-md border border-blue-200' : 'text-gray-600 bg-gray-50'}`}
                    >
                        <span>Public Areas</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${filter === 'FACILITY' ? 'bg-blue-200 text-blue-800' : 'bg-gray-200 text-gray-600'}`}>
                            {facilityCount}
                        </span>
                    </button>
                    <button
                        onClick={() => onFilterChange('VILLA')}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg flex items-center gap-2 ${filter === 'VILLA' ? 'bg-purple-50 text-purple-900 shadow-md border border-purple-200' : 'text-gray-600 bg-gray-50'}`}
                    >
                        <span>{t('admin_filter_villa')}</span>
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${filter === 'VILLA' ? 'bg-purple-200 text-purple-800' : 'bg-gray-200 text-gray-600'}`}>
                            {villaCount}
                        </span>
                    </button>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onRefresh}
                        disabled={isRefreshing}
                        className="p-3 rounded-xl border-2 border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-70 flex items-center gap-2"
                        title="Refresh list"
                    >
                        <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                        <span className="hidden sm:inline">{t('admin_refresh')}</span>
                    </button>
                    <button
                        onClick={onAddClick}
                        className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-5 py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg font-semibold whitespace-nowrap"
                    >
                        <Plus size={18} />
                        <span>{t('admin_add_location')}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
