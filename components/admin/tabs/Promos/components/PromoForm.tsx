import React from 'react';
import { Plus, Edit2, X, Tag, Calendar, Image as ImageIcon, Loader2 } from 'lucide-react';
import { PromoFormState } from '../types';

interface PromoFormProps {
    formData: PromoFormState;
    onChange: (data: PromoFormState) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving: boolean;
    isEdit: boolean;
}

export const PromoForm: React.FC<PromoFormProps> = ({
    formData, onChange, onSave, onCancel, isSaving, isEdit
}) => {
    return (
        <div className="bg-white p-6 rounded-2xl shadow-xl border-2 border-emerald-100 mb-6" data-promo-form>
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    {isEdit ? <><Edit2 size={20} className="text-emerald-600" /> Edit Promotion</> : <><Plus size={20} className="text-emerald-600" /> Create New Promotion</>}
                </h3>
                <button onClick={onCancel} className="text-gray-500 hover:bg-gray-100 p-2 rounded-lg transition-colors"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2"><Tag size={16} className="text-emerald-600" /> Title *</label>
                    <input type="text" className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none" value={formData.title} onChange={e => onChange({ ...formData, title: e.target.value })} placeholder="e.g. Early Bird Special" />
                </div>
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-bold text-gray-700 mb-2">Description *</label>
                    <textarea className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none resize-none" value={formData.description} onChange={e => onChange({ ...formData, description: e.target.value })} placeholder="Describe the promotion details..." rows={4} />
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2"><Tag size={16} className="text-emerald-600" /> Discount/Offer *</label>
                    <input type="text" className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none" value={formData.discount} onChange={e => onChange({ ...formData, discount: e.target.value })} placeholder="e.g. 30% OFF" />
                </div>
                <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2"><Calendar size={16} className="text-emerald-600" /> Valid Until *</label>
                    <input type="text" className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none" value={formData.validUntil} onChange={e => onChange({ ...formData, validUntil: e.target.value })} placeholder="e.g. Dec 31" />
                </div>
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-bold text-gray-700 mb-2 flex items-center gap-2"><ImageIcon size={16} className="text-emerald-600" /> Image URL (Optional)</label>
                    <input type="url" className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none" value={formData.imageUrl} onChange={e => onChange({ ...formData, imageUrl: e.target.value })} placeholder="https://example.com/image.jpg" />
                </div>
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-sm font-bold text-gray-700 mb-2">Tag Color</label>
                    <select className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 text-sm outline-none focus:border-emerald-500" value={formData.imageColor} onChange={e => onChange({ ...formData, imageColor: e.target.value })}>
                        <option value="bg-emerald-500">Emerald Green</option>
                        <option value="bg-blue-500">Blue</option>
                        <option value="bg-purple-500">Purple</option>
                        <option value="bg-orange-500">Orange</option>
                        <option value="bg-pink-500">Pink</option>
                    </select>
                </div>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button onClick={onCancel} className="px-6 py-2.5 bg-gray-100 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-200 transition-colors">Cancel</button>
                <button onClick={onSave} disabled={isSaving} className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-xl text-sm font-semibold shadow-lg disabled:opacity-70 flex items-center gap-2 hover:from-emerald-700 hover:to-emerald-800 transition-all">
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {isEdit ? 'Update Promotion' : 'Create Promotion'}
                </button>
            </div>
        </div>
    );
};
