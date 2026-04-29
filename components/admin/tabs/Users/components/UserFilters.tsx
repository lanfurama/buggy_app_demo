import React from 'react';
import { RefreshCw, Clock, Plus, X } from 'lucide-react';
import { UserRole } from '../../../../../types';
import { useTranslation } from '../../../../../contexts/LanguageContext';

interface UserFiltersProps {
    roleFilter: UserRole | 'ALL';
    onRoleFilterChange: (role: UserRole | 'ALL') => void;
    onRefresh: () => void;
    isRefreshing: boolean;
    onAddClick: () => void;
    showAddForm: boolean;
    onScheduleClick: () => void;
    isAdmin: boolean;
}

export const UserFilters: React.FC<UserFiltersProps> = ({
    roleFilter, onRoleFilterChange, onRefresh, isRefreshing, onAddClick, showAddForm, onScheduleClick, isAdmin
}) => {
    const { t } = useTranslation();

    return (
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <h2 className="text-xl font-bold text-gray-800 flex items-center">{t('admin_staff_management')}</h2>
            {isAdmin && (
                <div className="flex items-center space-x-2">
                    <button onClick={onRefresh} disabled={isRefreshing} className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-70" title={t('admin_refresh')}>
                        <RefreshCw size={18} className={isRefreshing ? 'animate-spin' : ''} />
                    </button>
                    <div className="flex bg-white rounded-lg border border-gray-200 p-1">
                        {(['ALL', UserRole.ADMIN, UserRole.SUPERVISOR, UserRole.STAFF, UserRole.DRIVER, UserRole.RECEPTION] as const).map(role => (
                            <button key={role} onClick={() => onRoleFilterChange(role)} className={`px-3 py-1 text-xs rounded ${roleFilter === role ? 'bg-emerald-100 text-emerald-800 font-bold' : 'text-gray-500'}`}>
                                {role === 'ALL' ? t('admin_filter_all') : t(`admin_filter_${role.toLowerCase()}`)}
                            </button>
                        ))}
                    </div>
                    {roleFilter === UserRole.DRIVER && (
                        <button onClick={onScheduleClick} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center justify-center space-x-2 shadow-md">
                            <Clock size={18} /><span>{t('admin_schedule')}</span>
                        </button>
                    )}
                    <button onClick={onAddClick} className="bg-emerald-600 text-white px-4 py-2 rounded-lg flex items-center justify-center space-x-2 shadow-md">
                        {showAddForm ? <X size={18} /> : <Plus size={18} />}
                        <span>{t('admin_add_staff')}</span>
                    </button>
                </div>
            )}
        </div>
    );
};
