import React from 'react';
import { KnowledgeTabProps } from './types';
import { useKnowledge } from './hooks/useKnowledge';
import { KnowledgeFilters } from './components/KnowledgeFilters';
import { KnowledgeTable } from './components/KnowledgeTable';
import { KnowledgeForm } from './components/KnowledgeForm';
import { useSuperAdminAuth } from '../../../../contexts/SuperAdminContext';

export const KnowledgeTab: React.FC<KnowledgeTabProps> = ({ knowledge, onDelete, onRefresh, setKnowledge }) => {
    const { requireSuperAdmin } = useSuperAdminAuth();
    const {
        editingItem,
        showForm,
        newItem,
        setNewItem,
        isSaving,
        isRefreshing,
        handleRefresh,
        handleSave,
        openForm,
        closeForm
    } = useKnowledge(onRefresh, setKnowledge);

    return (
        <>
            <KnowledgeFilters
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                onAddClick={() => showForm && !editingItem ? closeForm() : openForm()}
                showForm={showForm}
                isEdit={!!editingItem}
            />

            {showForm && (
                <KnowledgeForm
                    formData={newItem}
                    onChange={setNewItem}
                    onSave={() => requireSuperAdmin(handleSave)}
                    onCancel={closeForm}
                    isSaving={isSaving}
                    isEdit={!!editingItem}
                />
            )}

            <KnowledgeTable
                knowledge={knowledge}
                onEdit={openForm}
                onDelete={id => requireSuperAdmin(() => onDelete(id))}
            />
        </>
    );
};
