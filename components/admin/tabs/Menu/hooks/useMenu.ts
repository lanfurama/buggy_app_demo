import { useState, useMemo } from 'react';
import { MenuItem } from '../../../../../types';
import { useToast } from '../../../../../hooks/useToast';
import { useTranslation } from '../../../../../contexts/LanguageContext';
import { menuService } from '../services/menuService';
import { MenuCategory, MenuFormState } from '../types';

export const useMenu = (menu: MenuItem[], onRefresh: () => Promise<void>) => {
    const toast = useToast();
    const { t } = useTranslation();
    
    const [menuFilter, setMenuFilter] = useState<MenuCategory>('ALL');
    const [editingMenuItem, setEditingMenuItem] = useState<MenuItem | null>(null);
    const [showMenuItemForm, setShowMenuItemForm] = useState(false);
    const [newMenuItem, setNewMenuItem] = useState<MenuFormState>({ name: '', price: 0, category: 'Dining', description: '' });
    const [isSaving, setIsSaving] = useState(false);
    const [isTranslating, setIsTranslating] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setIsRefreshing(false);
        }
    };

    const filteredMenu = useMemo(() => {
        return menuFilter === 'ALL' ? menu : menu.filter(m => m.category === menuFilter);
    }, [menu, menuFilter]);

    const handleSave = async () => {
        if (!newMenuItem.name) {
            toast.error(t('admin_error_required'));
            return;
        }
        if (!newMenuItem.price || newMenuItem.price <= 0) {
            toast.error(t('admin_error_invalid'));
            return;
        }
        setIsSaving(true);
        try {
            let translations: MenuItem['translations'] = undefined;
            try {
                setIsTranslating(true);
                const contentToTranslate: Record<string, string> = { name: newMenuItem.name };
                if (newMenuItem.description) contentToTranslate.description = newMenuItem.description;
                
                const result = await menuService.translate(contentToTranslate);
                if (result && Object.keys(result).length > 0) translations = result;
            } catch (err) {
                console.warn('AI translation failed:', err);
            } finally {
                setIsTranslating(false);
            }

            const itemToSave = { ...newMenuItem, translations } as MenuItem;

            if (editingMenuItem && editingMenuItem.id) {
                await menuService.update(editingMenuItem.id, itemToSave);
                toast.success(`"${newMenuItem.name}" ${t('admin_success_updated')}`);
            } else {
                await menuService.add(itemToSave);
                toast.success(`"${newMenuItem.name}" ${t('admin_success_added')}`);
            }
            
            closeForm();
            await onRefresh();
        } catch (error) {
            console.error('Failed to save menu item:', error);
            toast.error(t('admin_error_save'));
        } finally {
            setIsSaving(false);
            setIsTranslating(false);
        }
    };

    const openForm = (item?: MenuItem) => {
        if (item) {
            setEditingMenuItem(item);
            setNewMenuItem({
                name: item.name,
                price: item.price,
                category: item.category,
                description: item.description || ''
            });
        } else {
            setEditingMenuItem(null);
            setNewMenuItem({ name: '', price: 0, category: 'Dining', description: '' });
        }
        setShowMenuItemForm(true);
    };

    const closeForm = () => {
        setShowMenuItemForm(false);
        setEditingMenuItem(null);
        setNewMenuItem({ name: '', price: 0, category: 'Dining', description: '' });
    };

    return {
        menuFilter, setMenuFilter,
        showMenuItemForm, openForm, closeForm,
        newMenuItem, setNewMenuItem,
        isSaving, isTranslating, isRefreshing,
        filteredMenu, handleRefresh, handleSave,
        editingMenuItem
    };
};
