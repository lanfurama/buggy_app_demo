import React from 'react';
import { Tag, RefreshCw, Plus, X } from 'lucide-react';

interface PromoFiltersProps {
    count: number;
    onRefresh: () => void;
    isRefreshing: boolean;
    onAddClick: () => void;
    showForm: boolean;
    isEdit: boolean;
}

export const PromoFilters: React.FC<PromoFiltersProps> = ({
    count, onRefresh, isRefreshing, onAddClick, showForm, isEdit
}) => {
    return (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-4 gap-3">
            <div>
                <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Tag className="text-emerald-600 flex-shrink-0" size={22} />
                    Active Promotions
                </h2>
                <p className="text-xs md:text-sm text-gray-500 mt-0.5">{count} promotion{count !== 1 ? 's' : ''} active</p>
            </div>
            <div className="flex items-center gap-2 w-full md:w-auto">
                <button
                    onClick={onRefresh}
                    disabled={isRefreshing}
                    className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-70"
                    title="Refresh"
                >
                    <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                </button>
                <button
                    onClick={onAddClick}
                    className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white px-5 py-2.5 rounded-xl flex items-center justify-center space-x-2 shadow-lg flex-1 md:flex-none font-semibold"
                >
                    {showForm && !isEdit ? (
                        <><X size={18} /><span>Cancel</span></>
                    ) : (
                        <><Plus size={18} /><span>Add Promotion</span></>
                    )}
                </button>
            </div>
        </div>
    );
};
