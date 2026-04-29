import React from 'react';
import { RefreshCw, Filter, Calendar, X } from 'lucide-react';
import { useTranslation } from '../../../../../contexts/LanguageContext';

interface HistoryFiltersProps {
    filterType: string;
    onFilterTypeChange: (type: string) => void;
    filterDate: string;
    onFilterDateChange: (date: string) => void;
    onRefresh?: () => void;
    isRefreshing: boolean;
}

export const HistoryFilters: React.FC<HistoryFiltersProps> = ({
    filterType, onFilterTypeChange, filterDate, onFilterDateChange, onRefresh, isRefreshing
}) => {
    const { t } = useTranslation();
    return (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <h2 className="text-xl font-bold text-gray-800 flex items-center">{t('admin_service_history') || 'Service Order History'}</h2>
            <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
                {onRefresh && (
                    <button
                        onClick={onRefresh}
                        disabled={isRefreshing}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 disabled:opacity-70"
                    >
                        <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                        {t('admin_refresh') || 'Refresh'}
                    </button>
                )}
                <div className="flex space-x-2 bg-white p-1.5 rounded-lg border border-gray-200">
                    <div className="flex items-center space-x-1 px-2 border-r border-gray-200">
                        <Filter size={14} className="text-gray-400" />
                        <select
                            className="text-sm text-gray-700 bg-transparent outline-none cursor-pointer"
                            value={filterType}
                            onChange={(e) => onFilterTypeChange(e.target.value)}
                        >
                            <option value="ALL">{t('admin_filter_all') || 'All Services'}</option>
                            <option value="BUGGY">{t('buggy') || 'Buggy'}</option>
                            <option value="DINING">{t('dining') || 'Dining'}</option>
                            <option value="SPA">{t('spa') || 'Spa'}</option>
                            <option value="POOL">{t('pool') || 'Pool'}</option>
                            <option value="BUTLER">{t('butler') || 'Butler'}</option>
                        </select>
                    </div>
                    <div className="flex items-center space-x-1 px-2">
                        <Calendar size={14} className="text-gray-400" />
                        <input
                            type="date"
                            className="text-sm text-gray-700 bg-transparent outline-none cursor-pointer"
                            value={filterDate}
                            onChange={(e) => onFilterDateChange(e.target.value)}
                        />
                        {filterDate && (
                            <button onClick={() => onFilterDateChange('')} className="text-gray-400 ">
                                <X size={14} />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
