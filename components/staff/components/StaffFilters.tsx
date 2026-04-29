import React from 'react';
import { ViewMode, ServiceTypeFilter } from '../types';

interface StaffFiltersProps {
    viewMode: ViewMode;
    setViewMode: (v: ViewMode) => void;
    serviceTypeFilter: ServiceTypeFilter;
    setServiceTypeFilter: (s: ServiceTypeFilter) => void;
    activeCount: number;
    deptCounts: Record<string, number>;
    showViewToggle?: boolean;
}

const DEPARTMENTS: ServiceTypeFilter[] = ['ALL', 'DINING', 'SPA', 'POOL', 'BUTLER', 'HOUSEKEEPING'];

export const StaffFilters: React.FC<StaffFiltersProps> = ({ viewMode, setViewMode, serviceTypeFilter, setServiceTypeFilter, activeCount, deptCounts, showViewToggle = true }) => {
    return (
        <div className="px-3 py-2 space-y-2">
            {showViewToggle && (
                <div className="flex bg-white rounded-[14px] p-1 shadow-sm border border-gray-100">
                    <button
                        onClick={() => setViewMode('ACTIVE')}
                        className={`flex-1 py-2.5 text-center font-['Barlow'] text-[13px] font-semibold rounded-[11px] transition-all ${viewMode === 'ACTIVE' ? 'bg-gradient-to-r from-orange-600 to-orange-500 text-white shadow-[0_4px_12px_rgba(234,88,12,0.25)]' : 'text-gray-400'}`}
                    >
                        Active
                        {activeCount > 0 && (
                            <span className={`ml-1.5 px-1.5 py-0.5 rounded-lg text-[11px] font-bold ${viewMode === 'ACTIVE' ? 'bg-white/25 text-white' : 'bg-gray-100 text-gray-400'}`}>
                                {activeCount}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={() => setViewMode('HISTORY')}
                        className={`flex-1 py-2.5 text-center font-['Barlow'] text-[13px] font-semibold rounded-[11px] transition-all ${viewMode === 'HISTORY' ? 'bg-gradient-to-r from-orange-600 to-orange-500 text-white shadow-[0_4px_12px_rgba(234,88,12,0.25)]' : 'text-gray-400'}`}
                    >
                        History
                    </button>
                </div>
            )}
            <div className="flex gap-1.5 overflow-x-auto scrollbar-hide snap-x snap-mandatory pb-1">
                {DEPARTMENTS.map(type => (
                    <button
                        key={type}
                        onClick={() => setServiceTypeFilter(type)}
                        className={`snap-start px-3.5 py-[7px] rounded-[10px] text-xs font-semibold font-['Barlow'] whitespace-nowrap transition-all min-h-[36px] shrink-0 border-[1.5px] ${serviceTypeFilter === type ? 'bg-orange-50 border-orange-500 text-orange-600' : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'}`}
                    >
                        {type}
                        {deptCounts[type] > 0 && <span className="ml-1 text-[11px] font-bold opacity-70">{deptCounts[type]}</span>}
                    </button>
                ))}
            </div>
        </div>
    );
};
