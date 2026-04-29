import React from 'react';
import { Loader2, X } from 'lucide-react';
import { UserFormState, User } from '../types';
import { UserRole } from '../../../../../types';

interface UserFormProps {
    formData: UserFormState;
    onChange: (data: UserFormState) => void;
    onSave: () => void;
    onCancel: () => void;
    isSaving: boolean;
    isEdit: boolean;
    title: string;
}

export const UserForm: React.FC<UserFormProps> = ({
    formData, onChange, onSave, onCancel, isSaving, isEdit, title
}) => {
    return (
        <div className={isEdit ? "fixed inset-0 bg-black/50 flex items-center justify-center z-50" : "bg-white p-4 rounded-xl shadow-lg border border-emerald-100 mb-6"} onClick={isEdit ? onCancel : undefined}>
            <div className={isEdit ? "bg-white rounded-xl shadow-2xl border border-gray-200 w-[90vw] max-w-lg p-6 relative" : ""} onClick={e => e.stopPropagation()}>
                {isEdit && <button onClick={onCancel} className="absolute top-4 right-4 text-gray-400"><X size={20} /></button>}
                <h3 className="text-sm font-bold text-gray-800 mb-4 uppercase">{title}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Display Name</label>
                        <input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 outline-none focus:ring-1 focus:ring-emerald-500" value={formData.lastName} onChange={e => onChange({ ...formData, lastName: e.target.value })} placeholder="e.g. StaffName" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Username / ID</label>
                        <input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 outline-none focus:ring-1 focus:ring-emerald-500" value={formData.roomNumber} onChange={e => onChange({ ...formData, roomNumber: e.target.value })} placeholder="Login ID" />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Role</label>
                        <select className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 outline-none focus:ring-1 focus:ring-emerald-500" value={formData.role} onChange={e => onChange({ ...formData, role: e.target.value as UserRole })}>
                            <option value={UserRole.STAFF}>Staff</option>
                            <option value={UserRole.DRIVER}>Driver</option>
                            <option value={UserRole.RECEPTION}>Reception</option>
                            <option value={UserRole.ADMIN}>Admin</option>
                            <option value={UserRole.SUPERVISOR}>Supervisor</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-500 mb-1">Department</label>
                        <input type="text" className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 outline-none focus:ring-1 focus:ring-emerald-500" value={formData.department} onChange={e => onChange({ ...formData, department: e.target.value })} placeholder="e.g. Dining" />
                    </div>
                    {formData.role === UserRole.DRIVER && (
                        <div>
                            <label className="block text-xs font-semibold text-gray-500 mb-1">Vehicle Type</label>
                            <select className="w-full border border-gray-300 rounded p-2 text-sm bg-gray-50 text-gray-900 outline-none focus:ring-1 focus:ring-emerald-500" value={formData.vehicleType || 'NORMAL'} onChange={e => onChange({ ...formData, vehicleType: e.target.value as any })}>
                                <option value="NORMAL">Normal Buggy</option>
                                <option value="VIP">VIP Buggy</option>
                            </select>
                        </div>
                    )}
                </div>
                <div className="flex justify-end gap-2 pt-2">
                    <button onClick={onCancel} className="px-6 py-2 rounded-lg text-sm font-bold bg-gray-500 text-white hover:bg-gray-600 transition-colors">Cancel</button>
                    <button onClick={onSave} disabled={isSaving} className={`px-6 py-2 rounded-lg text-sm font-bold text-white flex items-center gap-2 ${isEdit ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-800 hover:bg-emerald-900'} transition-colors disabled:opacity-70`}>
                        {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
                        {isEdit ? 'Save Changes' : 'Create Staff'}
                    </button>
                </div>
            </div>
        </div>
    );
};
