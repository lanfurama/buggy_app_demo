import React from 'react';
import { Loader2 } from 'lucide-react';
import { RoomTypeFormState, RoomType } from '../types';
import { Location } from '../../../../../types';

interface RoomTypeFormProps {
    formData: RoomTypeFormState;
    locations: Location[];
    onChange: (data: RoomTypeFormState) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving: boolean;
    isEdit: boolean;
}

export const RoomTypeForm: React.FC<RoomTypeFormProps> = ({
    formData, locations, onChange, onSave, onCancel, isSaving, isEdit
}) => {
    return (
        <div className="bg-white p-4 rounded-xl shadow-lg border border-emerald-100 mb-6">
            <h3 className="text-sm font-bold text-gray-800 mb-4 uppercase">{isEdit ? 'Edit Room Type' : 'Create Room Type'}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Type Name</label>
                    <input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none" value={formData.name} onChange={e => onChange({ ...formData, name: e.target.value })} placeholder="e.g. Lagoon Villa" />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Linked Location (Optional)</label>
                    <select className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none" value={formData.locationId} onChange={e => onChange({ ...formData, locationId: e.target.value })}>
                        <option value="">-- No Location Linked --</option>
                        {locations.map(loc => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
                    </select>
                </div>
                <div className="flex items-center gap-2 mt-2">
                    <input type="checkbox" id="isVipCheckbox" className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300" checked={formData.isVIP} onChange={e => onChange({ ...formData, isVIP: e.target.checked })} />
                    <label htmlFor="isVipCheckbox" className="text-sm font-medium text-gray-700">Is VIP Villa?</label>
                </div>
                <div className="col-span-1 md:col-span-2">
                    <label className="block text-xs font-semibold text-gray-500 mb-1">Description</label>
                    <input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 focus:ring-1 focus:ring-emerald-500 outline-none" value={formData.description} onChange={e => onChange({ ...formData, description: e.target.value })} placeholder="Brief description" />
                </div>
            </div>
            <div className="flex justify-end gap-2">
                <button onClick={onCancel} className="bg-gray-500 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-gray-600 transition-colors">Cancel</button>
                <button onClick={onSave} disabled={isSaving} className="bg-emerald-800 text-white px-6 py-2 rounded-lg text-sm font-bold disabled:opacity-70 flex items-center gap-2 hover:bg-emerald-900 transition-colors">
                    {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                    {isEdit ? 'Update Type' : 'Create Type'}
                </button>
            </div>
        </div>
    );
};
