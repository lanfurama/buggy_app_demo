import React from 'react';
import { X, Loader2, Languages } from 'lucide-react';
import { useTranslation } from '../../../../../contexts/LanguageContext';
import { MenuFormState } from '../types';

interface MenuFormProps {
    formData: MenuFormState;
    onChange: (data: MenuFormState) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving: boolean;
    isTranslating: boolean;
    isEdit: boolean;
}

export const MenuForm: React.FC<MenuFormProps> = ({
    formData, onChange, onSave, onCancel, isSaving, isTranslating, isEdit
}) => {
    const { t } = useTranslation();

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onCancel}>
            <div className="bg-white rounded-xl shadow-2xl border border-gray-200 w-full max-w-2xl p-6 relative max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
                <button onClick={onCancel} className="absolute top-4 right-4 text-gray-500 hover:bg-gray-100 p-2 rounded-lg transition-colors"><X size={20} /></button>
                <h3 className="text-lg font-bold text-gray-800 mb-6 pr-8">{isEdit ? t('admin_edit_menu_item') : t('admin_create_menu_item')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div className="col-span-1 md:col-span-2">
                        <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider">{t('name')} <span className="text-red-400">*</span></label>
                        <input type="text" className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none bg-gray-50/50" value={formData.name} onChange={e => onChange({ ...formData, name: e.target.value })} placeholder="e.g. Grilled Salmon" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider">{t('admin_price')} <span className="text-red-400">*</span></label>
                        <input type="number" step="0.01" className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none bg-gray-50/50" value={formData.price || ''} onChange={e => onChange({ ...formData, price: parseFloat(e.target.value) || 0 })} placeholder="e.g. 25000" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider">{t('admin_category')}</label>
                        <select className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none bg-gray-50/50" value={formData.category} onChange={e => onChange({ ...formData, category: e.target.value as any })}>
                            <option value="Dining">{t('admin_filter_dining')}</option>
                            <option value="Spa">{t('admin_filter_spa')}</option>
                            <option value="Pool">{t('admin_filter_pool')}</option>
                            <option value="Butler">{t('admin_filter_butler')}</option>
                        </select>
                    </div>
                    <div className="col-span-1 md:col-span-2">
                        <label className="block text-xs font-semibold text-gray-500 mb-1 uppercase tracking-wider">{t('admin_description')}</label>
                        <textarea className="w-full border border-gray-300 rounded-lg p-3 text-sm focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 outline-none bg-gray-50/50" value={formData.description} onChange={e => onChange({ ...formData, description: e.target.value })} placeholder="e.g. Fresh Atlantic salmon with lemon butter sauce" rows={3} />
                    </div>
                </div>
                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                    <button onClick={onCancel} className="px-6 py-2.5 rounded-lg text-sm font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">{t('admin_cancel')}</button>
                    <button onClick={onSave} disabled={isSaving} className="bg-emerald-600 text-white px-6 py-2.5 rounded-lg text-sm font-bold disabled:opacity-70 flex items-center gap-2 min-w-[140px] justify-center hover:bg-emerald-700 transition-all shadow-md">
                        {isTranslating ? <><Languages className="w-4 h-4 animate-pulse" /><span>Translating...</span></> : isSaving ? <><Loader2 className="w-4 h-4 animate-spin" /><span>Saving...</span></> : (isEdit ? t('admin_update_item') : t('admin_create_item'))}
                    </button>
                </div>
            </div>
        </div>
    );
};
