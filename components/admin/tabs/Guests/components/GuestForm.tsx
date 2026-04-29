import React from 'react';
import { Loader2, Download } from 'lucide-react';
import { GuestFormState, GuestEditFormState } from '../types';
import { RoomType, User } from '../../../../../types';

interface GuestFormProps {
    formData: GuestFormState | GuestEditFormState;
    roomTypes: RoomType[];
    onChange: (data: any) => void;
    onSave: () => void;
    onCancel: () => void;
    onCsvFileChange?: (file: File | null) => void;
    csvFile?: File | null;
    onCsvImport?: () => void;
    isSaving: boolean;
    isEdit: boolean;
}

export const GuestForm: React.FC<GuestFormProps> = ({
    formData, roomTypes, onChange, onSave, onCancel, onCsvFileChange, csvFile, onCsvImport, isSaving, isEdit
}) => {
    const isManual = 'firstName' in formData && !isEdit;
    return (
        <div className={isEdit ? "fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" : "bg-white p-6 rounded-xl shadow-lg border border-emerald-100 mb-6"}>
            <div className={isEdit ? "bg-white rounded-xl shadow-2xl border border-gray-200 w-[90vw] max-w-2xl p-6 relative max-h-[90vh] overflow-y-auto" : ""}>
                <h3 className="text-sm font-bold text-gray-800 mb-4 uppercase">{isEdit ? 'Edit Guest' : 'Manual Guest Entry'}</h3>
                <div className={isManual ? "flex gap-8 flex-col md:flex-row" : ""}>
                    <div className="flex-1">
                        <div className="grid grid-cols-2 gap-4 mb-4">
                            <div><label className="text-xs font-semibold text-gray-500 mb-1 block">First Name</label><input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50" value={'firstName' in formData ? formData.firstName : ''} onChange={e => onChange({ ...formData, firstName: e.target.value })} /></div>
                            <div><label className="text-xs font-semibold text-gray-500 mb-1 block">Last Name</label><input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50" value={formData.lastName} onChange={e => onChange({ ...formData, lastName: e.target.value })} /></div>
                            <div className="col-span-2"><label className="text-xs font-semibold text-gray-500 mb-1 block">Full Name</label><input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50" value={'fullName' in formData ? formData.fullName : ''} onChange={e => onChange({ ...formData, fullName: e.target.value })} /></div>
                            <div><label className="text-xs font-semibold text-gray-500 mb-1 block">Room #</label><input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50" value={'room' in formData ? formData.room : formData.roomNumber} onChange={e => onChange({ ...formData, ['room' in formData ? 'room' : 'roomNumber']: e.target.value })} /></div>
                            <div><label className="text-xs font-semibold text-gray-500 mb-1 block">Villa Type</label>
                                <select className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50" value={'type' in formData ? formData.type : formData.villaType} onChange={e => onChange({ ...formData, ['type' in formData ? 'type' : 'villaType']: e.target.value })}>
                                    {roomTypes.map(rt => <option key={rt.id} value={rt.name}>{rt.name}</option>)}
                                </select>
                            </div>
                            <div><label className="text-xs font-semibold text-gray-500 mb-1 block">Language</label>
                                <select className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50" value={formData.language} onChange={e => onChange({ ...formData, language: e.target.value })}>
                                    {['English', 'Vietnamese', 'Korean', 'Japanese', 'Chinese', 'French', 'Russian'].map(l => <option key={l} value={l}>{l}</option>)}
                                </select>
                            </div>
                            <div><label className="text-xs font-semibold text-gray-500 mb-1 block">Check-In</label><input type="datetime-local" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50" value={formData.checkIn} onChange={e => onChange({ ...formData, checkIn: e.target.value })} /></div>
                            <div><label className="text-xs font-semibold text-gray-500 mb-1 block">Check-Out</label><input type="datetime-local" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50" value={formData.checkOut} onChange={e => onChange({ ...formData, checkOut: e.target.value })} /></div>
                        </div>
                        <div className="flex gap-2">
                            {isEdit && <button onClick={onCancel} className="bg-gray-500 text-white px-6 py-2 rounded-lg text-sm font-bold">Cancel</button>}
                            <button onClick={onSave} disabled={isSaving} className="bg-emerald-800 text-white px-4 py-2 rounded-lg text-sm font-bold flex-1 disabled:opacity-70 flex items-center justify-center gap-2">{isSaving && <Loader2 className="w-4 h-4 animate-spin" />}{isEdit ? 'Update Guest' : 'Add Guest'}</button>
                        </div>
                    </div>
                    {isManual && onCsvFileChange && onCsvImport && (
                        <div className="flex-1 border-l pl-8 border-gray-200">
                            <h3 className="text-sm font-bold text-gray-800 mb-4 uppercase">Bulk Import (CSV)</h3>
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center relative">
                                <input type="file" accept=".csv" onChange={e => onCsvFileChange(e.target.files?.[0] || null)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                                <Download className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                                <p className="text-sm text-gray-600">{csvFile ? csvFile.name : 'Upload CSV'}</p>
                            </div>
                            <button onClick={onCsvImport} disabled={!csvFile} className="mt-4 bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-bold w-full disabled:opacity-50">Process Import</button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
