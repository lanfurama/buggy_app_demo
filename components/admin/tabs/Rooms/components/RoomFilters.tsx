import React from 'react';
import { RefreshCw, Grid3x3, List, X, Plus } from 'lucide-react';
import { RoomView } from '../types';

interface RoomFiltersProps {
    view: RoomView;
    onViewChange: (view: RoomView) => void;
    onRefresh: () => void;
    isRefreshing: boolean;
    onAddClick: () => void;
    showForm: boolean;
}

export const RoomFilters: React.FC<RoomFiltersProps> = ({
    view, onViewChange, onRefresh, isRefreshing, onAddClick, showForm
}) => {
    return (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <h2 className="text-xl font-bold text-gray-800 flex items-center">
                {view === 'TYPES' ? 'Room Definitions' : 'Room Inventory'}
            </h2>
            <div className="flex items-center space-x-2">
                <button onClick={onRefresh} disabled={isRefreshing} className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-70" title="Refresh">
                    <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
                </button>
                <div className="flex bg-white rounded-lg border border-gray-200 p-1">
                    <button onClick={() => onViewChange('TYPES')} className={`px-3 py-1 text-xs rounded flex items-center gap-1.5 ${view === 'TYPES' ? 'bg-emerald-100 text-emerald-800 font-bold' : 'text-gray-500'}`}>
                        <Grid3x3 size={14} /><span>Types</span>
                    </button>
                    <button onClick={() => onViewChange('LIST')} className={`px-3 py-1 text-xs rounded flex items-center gap-1.5 ${view === 'LIST' ? 'bg-emerald-100 text-emerald-800 font-bold' : 'text-gray-500'}`}>
                        <List size={14} /><span>List</span>
                    </button>
                </div>
                <button onClick={onAddClick} className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center justify-center space-x-2 shadow-md">
                    {showForm ? <X size={18} /> : <Plus size={18} />}
                    <span>{showForm ? 'Cancel' : view === 'TYPES' ? 'Add Type' : 'Add Room'}</span>
                </button>
            </div>
        </div>
    );
};
