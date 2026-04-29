import React from 'react';
import { Pencil, Key, Trash2, Shield, Users } from 'lucide-react';
import { User, UserRole } from '../../../../../types';

interface UserTableProps {
    users: User[];
    roleFilter: UserRole | 'ALL';
    onEdit: (u: User) => void;
    onResetPassword: (id: string) => void;
    onDelete: (id: string) => void;
}

export const UserTable: React.FC<UserTableProps> = ({ users, roleFilter, onEdit, onResetPassword, onDelete }) => {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto mb-6">
            <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                        <th className="p-4 text-sm font-semibold text-gray-600">Name / ID</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">Role</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">Department</th>
                        {roleFilter === UserRole.DRIVER && <th className="p-4 text-sm font-semibold text-gray-600">Vehicle Type</th>}
                        <th className="p-4 text-sm font-semibold text-gray-600 text-right">Action</th>
                    </tr>
                </thead>
                <tbody>
                    {users.map((u) => (
                        <tr key={u.id || u.roomNumber} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                            <td className="p-4"><div className="font-bold text-gray-800">{u.lastName}</div><div className="text-xs text-gray-500">ID: {u.roomNumber}</div></td>
                            <td className="p-4"><span className={`px-2 py-1 rounded text-xs font-bold ${u.role === UserRole.ADMIN ? 'bg-red-100 text-red-800' : u.role === UserRole.SUPERVISOR ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'}`}>{u.role}</span></td>
                            <td className="p-4"><span className="text-sm text-gray-600 flex items-center">{u.role === UserRole.ADMIN ? <Shield size={14} className="mr-1 text-amber-500" /> : u.role === UserRole.SUPERVISOR ? <Users size={14} className="mr-1 text-amber-500" /> : <div className="w-2 h-2 rounded-full bg-emerald-500 mr-2"></div>}{u.department || 'General'}</span></td>
                            {roleFilter === UserRole.DRIVER && <td className="p-4"><span className={`px-2 py-1 rounded text-xs font-bold ${u.vehicleType === 'VIP' ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-800'}`}>{u.vehicleType || 'NORMAL'}</span></td>}
                            <td className="p-4 text-right flex justify-end space-x-1">
                                <button onClick={() => onEdit(u)} className="text-blue-500 p-2 hover:bg-blue-50 rounded-lg" title="Edit Staff"><Pencil size={16} /></button>
                                {u.id && <button onClick={() => onResetPassword(u.id!)} className="text-amber-500 p-2 hover:bg-amber-50 rounded-lg" title="Reset Password"><Key size={16} /></button>}
                                {u.id && <button onClick={() => onDelete(u.id!)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg" title="Delete Staff"><Trash2 size={16} /></button>}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
