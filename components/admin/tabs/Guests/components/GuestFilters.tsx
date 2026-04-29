import React from 'react';
import { Search, RefreshCw, Download, Plus, X } from 'lucide-react';
import { GuestStatusFilter } from '../types';

interface GuestFiltersProps {
    searchQuery: string;
    onSearchChange: (val: string) => void;
    statusFilter: GuestStatusFilter;
    onStatusChange: (val: GuestStatusFilter) => void;
    onRefresh: () => void;
    isRefreshing: boolean;
    onExport: () => void;
    onAddClick: () => void;
    showAddForm: boolean;
}

export const GuestFilters: React.FC<GuestFiltersProps> = ({
    searchQuery, onSearchChange, statusFilter, onStatusChange, onRefresh, isRefreshing, onExport, onAddClick, showAddForm
}) => {
    return (
        <div className="flex flex-col xl:flex-row justify-between items-stretch xl:items-center mb-6 gap-4">
            <h2 className="text-xl font-bold text-gray-800 flex items-center shrink-0">Guest Management</h2>
            <div className="flex flex-col sm:flex-row gap-3 w-full xl:w-auto xl:min-w-0 xl:items-center xl:justify-end">
                <div className="relative w-full sm:min-w-[200px] sm:max-w-md xl:max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
                    <input type="search" value={searchQuery} onChange={e => onSearchChange(e.target.value)} placeholder="Search name, room, code…" className="w-full pl-10 pr-3 py-2 text-sm rounded-lg border border-gray-200 bg-white text-gray-900 shadow-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500" />
                </div>
                <div className="flex items-center flex-wrap gap-2">
                    <button onClick={onRefresh} disabled={isRefreshing} className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-70" title="Refresh">
                        <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                    </button>
                    <div className="flex space-x-2 bg-white p-1.5 rounded-lg border border-gray-200">
                        <select className="text-sm text-gray-700 bg-transparent outline-none cursor-pointer" value={statusFilter} onChange={e => onStatusChange(e.target.value as any)}>
                            <option value="ALL">All Status</option>
                            <option value="Active">Active</option>
                            <option value="Future">Future</option>
                            <option value="Expired">Expired</option>
                        </select>
                    </div>
                    <button onClick={onExport} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center justify-center space-x-2 shadow-md"><Download size={18} /><span>Export</span></button>
                    <button onClick={onAddClick} className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center justify-center space-x-2 shadow-md">
                        {showAddForm ? <X size={18} /> : <Plus size={18} />}
                        <span>{showAddForm ? 'Cancel' : 'Add Guest'}</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
