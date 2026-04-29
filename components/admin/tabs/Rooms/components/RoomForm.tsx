import React from 'react';
import { Loader2, Upload } from 'lucide-react';
import { RoomFormState, RoomType } from '../types';

interface RoomFormProps {
    formData: RoomFormState;
    roomTypes: RoomType[];
    resortName: string;
    onChange: (data: RoomFormState) => void;
    onSave: () => void;
    onCsvFileChange: (file: File | null) => void;
    csvFile: File | null;
    onCsvImport: () => void;
    isSaving: boolean;
    isEdit: boolean;
}

export const RoomForm: React.FC<RoomFormProps> = ({
    formData, roomTypes, resortName, onChange, onSave, onCsvFileChange, csvFile, onCsvImport, isSaving, isEdit
}) => {
    return (
        <div className="bg-white p-6 rounded-xl shadow-lg border border-emerald-100 mb-6">
            <div className="flex gap-8 flex-col md:flex-row">
                <div className="flex-1">
                    <h3 className="text-sm font-bold text-gray-800 mb-4 uppercase">{isEdit ? 'Edit Room' : 'Manual Room Entry'}</h3>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                        <div className="col-span-2">
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Room Number</label>
                            <input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 outline-none focus:ring-1 focus:ring-emerald-500" placeholder="e.g. 105" value={formData.number} onChange={e => onChange({ ...formData, number: e.target.value })} />
                        </div>
                        <div className="col-span-2">
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Room Type</label>
                            <select className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 outline-none focus:ring-1 focus:ring-emerald-500" value={formData.typeId} onChange={e => onChange({ ...formData, typeId: e.target.value })}>
                                <option value="">-- Select Type --</option>
                                {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Status</label>
                            <select className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 outline-none focus:ring-1 focus:ring-emerald-500" value={formData.status} onChange={e => onChange({ ...formData, status: e.target.value as any })}>
                                <option value="Available">Available</option>
                                <option value="Occupied">Occupied</option>
                                <option value="Maintenance">Maintenance</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Management</label>
                            <select className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 outline-none focus:ring-1 focus:ring-emerald-500" value={formData.managementType} onChange={e => onChange({ ...formData, managementType: e.target.value as any })}>
                                <option value="FURAMA_MANAGED">{resortName} Managed</option>
                                <option value="OWNER_MANAGED">Owner Managed</option>
                            </select>
                        </div>
                    </div>
                    <button onClick={onSave} disabled={isSaving} className="bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-bold w-full disabled:opacity-70 flex items-center justify-center gap-2">
                        {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                        {isEdit ? 'Update Room' : 'Add Room'}
                    </button>
                </div>
                {!isEdit && (
                    <>
                        <div className="w-px bg-gray-200 hidden md:block"></div>
                        <div className="flex-1">
                            <h3 className="text-sm font-bold text-gray-800 mb-4 uppercase">Bulk Import Rooms (CSV)</h3>
                            <p className="text-xs text-gray-500 mb-4">Format: RoomNumber, RoomTypeName (Must match existing Type)</p>
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer relative">
                                <input type="file" accept=".csv" onChange={e => onCsvFileChange(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                                <Upload className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                                <p className="text-sm text-gray-600 font-medium">{csvFile ? csvFile.name : 'Click to Upload CSV'}</p>
                            </div>
                            <button onClick={onCsvImport} disabled={!csvFile} className="mt-4 bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-bold w-full disabled:opacity-50">Process Import</button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};
