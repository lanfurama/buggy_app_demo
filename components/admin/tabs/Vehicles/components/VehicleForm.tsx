import React from 'react';
import { VehicleFormState, Vehicle } from '../types';

interface VehicleFormProps {
    formData: VehicleFormState;
    onChange: (data: VehicleFormState) => void;
    onSave: (e: React.FormEvent) => void;
    onCancel: () => void;
    isEdit: boolean;
}

export const VehicleForm: React.FC<VehicleFormProps> = ({ formData, onChange, onSave, onCancel, isEdit }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-5 border border-gray-100">
                <h2 className="text-lg font-bold mb-4 text-gray-800">{isEdit ? 'Edit Vehicle' : 'Add New Vehicle'}</h2>
                <form onSubmit={onSave} className="space-y-3">
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Vehicle Number</label>
                        <input type="text" value={formData.vehicle_number} onChange={e => onChange({ ...formData, vehicle_number: e.target.value })} className="w-full px-3 py-1.5 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 text-sm" required placeholder="e.g. FO 01" />
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Model</label>
                        <input type="text" value={formData.model} onChange={e => onChange({ ...formData, model: e.target.value })} className="w-full px-3 py-1.5 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 text-sm" required placeholder="e.g. Club car" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Type</label>
                            <select value={formData.vehicle_type} onChange={e => onChange({ ...formData, vehicle_type: e.target.value })} className="w-full px-2 py-1.5 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 text-sm bg-white" required>
                                <option value="">Select</option>
                                <option value="6">6-seater</option>
                                <option value="8">8-seater</option>
                                <option value="14">14-seater</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Capacity</label>
                            <input type="number" value={formData.capacity} onChange={e => onChange({ ...formData, capacity: parseInt(e.target.value) || 0 })} className="w-full px-3 py-1.5 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 text-sm" required min="1" max="20" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Color</label>
                            <input type="text" value={formData.color} onChange={e => onChange({ ...formData, color: e.target.value })} className="w-full px-3 py-1.5 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 text-sm" required />
                        </div>
                        <div>
                            <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Year</label>
                            <input type="number" value={formData.year_of_manufacture} onChange={e => onChange({ ...formData, year_of_manufacture: parseInt(e.target.value) || 0 })} className="w-full px-3 py-1.5 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 text-sm" min="1990" max={new Date().getFullYear() + 5} />
                        </div>
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Status</label>
                        <select value={formData.status} onChange={e => onChange({ ...formData, status: e.target.value as Vehicle['status'] })} className="w-full px-2 py-1.5 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 text-sm bg-white" required>
                            <option value="AVAILABLE">Available</option>
                            <option value="IN_USE">In Use</option>
                            <option value="MAINTENANCE">Maintenance</option>
                            <option value="OUT_OF_SERVICE">Out of Service</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">Remarks</label>
                        <textarea value={formData.remark} onChange={e => onChange({ ...formData, remark: e.target.value })} className="w-full px-3 py-1.5 border border-gray-200 rounded-lg outline-none focus:ring-1 focus:ring-emerald-500 text-sm" rows={2} placeholder="Optional notes..." />
                    </div>
                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onCancel} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 px-4 rounded-lg transition-colors text-sm font-medium border border-gray-200">Cancel</button>
                        <button type="submit" className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-lg transition-colors text-sm font-bold shadow-sm">
                            {isEdit ? 'Update' : 'Create'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
