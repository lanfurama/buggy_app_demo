import React from 'react';
import { Loader2 } from 'lucide-react';
import { EventFormState } from '../types';

interface EventFormProps {
    formData: EventFormState;
    onChange: (data: EventFormState) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving: boolean;
    isEdit: boolean;
}

export const EventForm: React.FC<EventFormProps> = ({
    formData, onChange, onSave, onCancel, isSaving, isEdit
}) => {
    return (
        <div className="bg-white p-4 rounded-xl shadow-lg border border-emerald-100 mb-6">
            <h3 className="text-sm font-bold text-gray-800 mb-4 uppercase">{isEdit ? 'Edit Event' : 'Create Event'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Title <span className="text-red-400">*</span></label>
                    <input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none" value={formData.title} onChange={e => onChange({ ...formData, title: e.target.value })} placeholder="e.g. Pool Party" />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Date <span className="text-red-400">*</span></label>
                    <input type="date" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none" value={formData.date} onChange={e => onChange({ ...formData, date: e.target.value })} />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Time <span className="text-red-400">*</span></label>
                    <input type="time" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none" value={formData.time} onChange={e => onChange({ ...formData, time: e.target.value })} />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Location <span className="text-red-400">*</span></label>
                    <input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none" value={formData.location} onChange={e => onChange({ ...formData, location: e.target.value })} placeholder="e.g. Lagoon Pool" />
                </div>
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Description (Optional)</label>
                    <textarea className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none" value={formData.description} onChange={e => onChange({ ...formData, description: e.target.value })} placeholder="Event description..." rows={3} />
                </div>
            </div>
            <div className="flex justify-end gap-2">
                <button onClick={onCancel} className="bg-gray-500 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-gray-600 transition-colors">Cancel</button>
                <button onClick={onSave} disabled={isSaving} className="bg-emerald-800 text-white px-6 py-2 rounded-lg text-sm font-bold disabled:opacity-70 flex items-center gap-2 hover:bg-emerald-900 transition-colors">
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {isEdit ? 'Update Event' : 'Create Event'}
                </button>
            </div>
        </div>
    );
};
