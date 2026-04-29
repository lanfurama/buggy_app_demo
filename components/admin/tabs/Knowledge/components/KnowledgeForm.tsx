import React from 'react';
import { Loader2 } from 'lucide-react';
import { KnowledgeFormState } from '../types';

interface KnowledgeFormProps {
    formData: KnowledgeFormState;
    onChange: (data: KnowledgeFormState) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving: boolean;
    isEdit: boolean;
}

export const KnowledgeForm: React.FC<KnowledgeFormProps> = ({
    formData, onChange, onSave, onCancel, isSaving, isEdit
}) => {
    return (
        <div className="bg-white p-4 rounded-xl shadow-lg border border-emerald-100 mb-6">
            <h3 className="text-sm font-bold text-gray-800 mb-4 uppercase">{isEdit ? 'Edit Knowledge Item' : 'Create Knowledge Item'}</h3>
            <div className="grid grid-cols-1 gap-4 mb-4">
                <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Question</label>
                    <input
                        type="text"
                        className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none"
                        value={formData.question}
                        onChange={e => onChange({ ...formData, question: e.target.value })}
                        placeholder="e.g. What is the check-out time?"
                    />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Answer</label>
                    <textarea
                        className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none"
                        value={formData.answer}
                        onChange={e => onChange({ ...formData, answer: e.target.value })}
                        placeholder="e.g. Check-out time is 12:00 PM."
                        rows={4}
                    />
                </div>
            </div>
            <div className="flex justify-end gap-2">
                <button
                    onClick={onCancel}
                    className="bg-gray-500 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-gray-600 transition-colors"
                >
                    Cancel
                </button>
                <button
                    onClick={onSave}
                    disabled={isSaving}
                    className="bg-emerald-800 text-white px-6 py-2 rounded-lg text-sm font-bold disabled:opacity-70 flex items-center gap-2 hover:bg-emerald-900 transition-colors"
                >
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {isEdit ? 'Update Knowledge Item' : 'Create Knowledge Item'}
                </button>
            </div>
        </div>
    );
};
