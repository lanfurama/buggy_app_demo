import { useState } from 'react';
import { KnowledgeItem } from '../../../../../types';
import { useToast } from '../../../../../hooks/useToast';
import { knowledgeService } from '../services/knowledgeService';
import { KnowledgeFormState } from '../types';

export const useKnowledge = (onRefresh: () => Promise<void>, setKnowledge: (knowledge: KnowledgeItem[]) => void) => {
    const toast = useToast();
    const [editingItem, setEditingItem] = useState<KnowledgeItem | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [newItem, setNewItem] = useState<KnowledgeFormState>({ question: '', answer: '' });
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
        if (!newItem.question || !newItem.answer) {
            toast.error('Please fill in both question and answer.');
            return;
        }
        setIsSaving(true);
        try {
            if (editingItem) {
                const updated = await knowledgeService.update(editingItem.id, newItem);
                toast.success(`Knowledge item "${updated.question}" updated successfully!`);
            } else {
                await knowledgeService.add(newItem);
                toast.success(`Knowledge item "${newItem.question}" created successfully!`);
            }
            
            closeForm();
            
            try {
                const refreshed = await knowledgeService.getAll();
                setKnowledge(refreshed);
            } catch (error) {
                console.error('Failed to refresh knowledge base:', error);
            }
            
            await onRefresh();
        } catch (error: any) {
            console.error('Failed to save knowledge item:', error);
            toast.error(`Failed to save knowledge item: ${error?.message || 'Unknown error'}`);
        } finally {
            setIsSaving(false);
        }
    };

    const openForm = (item?: KnowledgeItem) => {
        if (item) {
            setEditingItem(item);
            setNewItem({
                question: item.question,
                answer: item.answer
            });
        } else {
            setEditingItem(null);
            setNewItem({ question: '', answer: '' });
        }
        setShowForm(true);
    };

    const closeForm = () => {
        setShowForm(false);
        setEditingItem(null);
        setNewItem({ question: '', answer: '' });
    };

    return {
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
    };
};
