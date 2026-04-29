import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';
import { useMenu } from './hooks/useMenu';
import { MenuFilters } from './components/MenuFilters';
import { MenuTable } from './components/MenuTable';
import { MenuForm } from './components/MenuForm';
import { useSuperAdminAuth } from '../../../../contexts/SuperAdminContext';

export const MenuTab: React.FC = () => {
    const { data, refreshData, guardedDelete } = useOutletContext<AdminOutletContext>();
    const menu = data.menu;
    const onRefresh = () => refreshData('menu');
    const onDelete = (id: string) => guardedDelete(id, 'MENU_ITEM', () => refreshData('menu'));

    const { requireSuperAdmin } = useSuperAdminAuth();
    const {
        menuFilter, setMenuFilter,
        showMenuItemForm, openForm, closeForm,
        newMenuItem, setNewMenuItem,
        isSaving, isTranslating, isRefreshing,
        filteredMenu, handleRefresh, handleSave,
        editingMenuItem
    } = useMenu(menu, onRefresh);

    return (
        <>
            <MenuFilters
                filter={menuFilter}
                onFilterChange={setMenuFilter}
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                onAddClick={() => showMenuItemForm ? closeForm() : openForm()}
                showForm={showMenuItemForm}
                isEdit={!!editingMenuItem}
            />

            <MenuTable
                menu={filteredMenu}
                onEdit={openForm}
                onDelete={onDelete}
            />

            {showMenuItemForm && (
                <MenuForm
                    formData={newMenuItem}
                    onChange={setNewMenuItem}
                    onSave={() => requireSuperAdmin(handleSave)}
                    onCancel={closeForm}
                    isSaving={isSaving}
                    isTranslating={isTranslating}
                    isEdit={!!editingMenuItem}
                />
            )}
        </>
    );
};
