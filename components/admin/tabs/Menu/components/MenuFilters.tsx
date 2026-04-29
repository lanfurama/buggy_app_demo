import React from 'react';
import { RefreshCw, Plus, X } from 'lucide-react';
import { useTranslation } from '../../../../../contexts/LanguageContext';
import { MenuCategory } from '../types';

interface MenuFiltersProps {
    filter: MenuCategory;
    onFilterChange: (filter: MenuCategory) => void;
    onRefresh: () => void;
    isRefreshing: boolean;
    onAddClick: () => void;
    showForm: boolean;
    isEdit: boolean;
}

export const MenuFilters: React.FC<MenuFiltersProps> = ({
    filter, onFilterChange, onRefresh, isRefreshing, onAddClick, showForm, isEdit
}) => {
    const { t } = useTranslation();

    return (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <h2 className="text-xl font-bold text-gray-800 flex items-center">{t('admin_menu_management')}</h2>
            <div className="flex items-center space-x-2 w-full md:w-auto">
                <div className="flex bg-white rounded-lg border border-gray-200 p-1">
                    {(['ALL', 'Dining', 'Spa', 'Pool', 'Butler'] as MenuCategory[]).map(cat => (
                        <button
                            key={cat}
                            onClick={() => onFilterChange(cat)}
                            className={`px-3 py-1 text-xs rounded ${filter === cat ? 'bg-gray-100 text-gray-800 font-bold' : 'text-gray-500'}`}
                        >
                            {cat === 'ALL' ? t('admin_filter_all') : t(`admin_filter_${cat.toLowerCase()}`)}
                        </button>
                    ))}
                </div>
                <button
                    onClick={onRefresh}
                    disabled={isRefreshing}
                    className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-70"
                    title={t('admin_refresh')}
                >
                    <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                </button>
                <button
                    onClick={onAddClick}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center justify-center space-x-2 shadow-md flex-1 md:flex-none"
                >
                    {showForm && !isEdit ? <X size={18} /> : <Plus size={18} />}
                    <span>{showForm && !isEdit ? t('admin_cancel') : t('admin_add_item')}</span>
                </button>
            </div>
        </div>
    );
};
