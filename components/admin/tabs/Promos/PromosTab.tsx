import React, { useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';
import { usePromos } from './hooks/usePromos';
import { PromoFilters } from './components/PromoFilters';
import { PromoTable } from './components/PromoTable';
import { PromoForm } from './components/PromoForm';
import { useSuperAdminAuth } from '../../../../contexts/SuperAdminContext';
import { Promotion } from '../../../../types';

export const PromosTab: React.FC = () => {
    const { data, refreshData, setData, guardedDelete } = useOutletContext<AdminOutletContext>();
    const promotions = data.promotions;
    const onRefresh = () => refreshData('promotions');
    const setPromotions = useCallback((p: Promotion[]) => setData(prev => ({ ...prev, promotions: p })), [setData]);
    const onDelete = (id: string) => guardedDelete(id, 'PROMOTION', () => refreshData('promotions'));

    const { requireSuperAdmin } = useSuperAdminAuth();
    const {
        editingPromotion,
        showPromotionForm,
        newPromotion,
        setNewPromotion,
        isSaving,
        isRefreshing,
        handleRefresh,
        handleSave,
        openForm,
        closeForm
    } = usePromos(onRefresh, setPromotions);

    const handleDelete = (id: string, _title: string) => {
        onDelete(id);
    };

    const handleEdit = (promo: any) => {
        openForm(promo);
        setTimeout(() => {
            const formElement = document.querySelector('[data-promo-form]');
            if (formElement) {
                formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 100);
    };

    return (
        <>
            <PromoFilters
                count={promotions.length}
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                onAddClick={() => showPromotionForm && !editingPromotion ? closeForm() : openForm()}
                showForm={showPromotionForm}
                isEdit={!!editingPromotion}
            />

            {showPromotionForm && (
                <PromoForm
                    formData={newPromotion}
                    onChange={setNewPromotion}
                    onSave={() => requireSuperAdmin(handleSave)}
                    onCancel={closeForm}
                    isSaving={isSaving}
                    isEdit={!!editingPromotion}
                />
            )}

            <PromoTable
                promotions={promotions}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onAddFirst={() => openForm()}
            />
        </>
    );
};
