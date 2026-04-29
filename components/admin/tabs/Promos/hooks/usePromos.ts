import { useState } from 'react';
import { Promotion } from '../../../../../types';
import { useToast } from '../../../../../hooks/useToast';
import { promoService } from '../services/promoService';
import { PromoFormState } from '../types';

export const usePromos = (onRefresh: () => Promise<void>, setPromotions: (promotions: Promotion[]) => void) => {
    const toast = useToast();
    const [editingPromotion, setEditingPromotion] = useState<Promotion | null>(null);
    const [showPromotionForm, setShowPromotionForm] = useState(false);
    const [newPromotion, setNewPromotion] = useState<PromoFormState>({ 
        title: '', description: '', discount: '', validUntil: '', imageColor: 'bg-emerald-500', imageUrl: '' 
    });
    const [isSaving, setIsSaving] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleSave = async () => {
        if (!newPromotion.title || !newPromotion.description || !newPromotion.discount || !newPromotion.validUntil) {
            toast.error('Please fill in all required fields.');
            return;
        }
        setIsSaving(true);
        try {
            if (editingPromotion) {
                const updated = await promoService.update(editingPromotion.id, newPromotion);
                toast.success(`Promotion "${updated.title}" updated successfully!`);
            } else {
                await promoService.add(newPromotion);
                toast.success(`Promotion "${newPromotion.title}" created successfully!`);
            }
            
            closeForm();
            
            try {
                const refreshedPromotions = await promoService.getAll();
                setPromotions(refreshedPromotions);
            } catch (error) {
                console.error('Failed to refresh promotions cache:', error);
            }
            
            await onRefresh();
        } catch (error: any) {
            console.error('Failed to save promotion:', error);
            toast.error(`Failed to save promotion: ${error?.message || 'Unknown error'}`);
        } finally {
            setIsSaving(false);
        }
    };

    const openForm = (promo?: Promotion) => {
        if (promo) {
            setEditingPromotion(promo);
            setNewPromotion({
                title: promo.title,
                description: promo.description,
                discount: promo.discount,
                validUntil: promo.validUntil,
                imageColor: promo.imageColor || 'bg-emerald-500',
                imageUrl: promo.imageUrl || ''
            });
            // Scroll logic remains in component for DOM access
        } else {
            setEditingPromotion(null);
            setNewPromotion({ title: '', description: '', discount: '', validUntil: '', imageColor: 'bg-emerald-500', imageUrl: '' });
        }
        setShowPromotionForm(true);
    };

    const closeForm = () => {
        setShowPromotionForm(false);
        setEditingPromotion(null);
        setNewPromotion({ title: '', description: '', discount: '', validUntil: '', imageColor: 'bg-emerald-500', imageUrl: '' });
    };

    return {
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
    };
};
