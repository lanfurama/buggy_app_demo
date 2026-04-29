import React, { useState } from 'react';
import { Pencil, Trash2, Check, Copy, RefreshCw } from 'lucide-react';
import { User } from '../../../../../types';
import { getGuestStatus } from '../hooks/useGuests';
import { useToast } from '../../../../../hooks/useToast';
import { guestService } from '../services/guestService';

interface GuestTableProps {
    guests: User[];
    onEdit: (u: User) => void;
    onDelete: (id: string) => void;
    onRefresh: () => void;
}

export const GuestTable: React.FC<GuestTableProps> = ({ guests, onEdit, onDelete, onRefresh }) => {
    const toast = useToast();
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const handleCopy = async (id: string, code: string) => {
        try {
            await navigator.clipboard.writeText(code);
            setCopiedId(id);
            setTimeout(() => setCopiedId(null), 2000);
        } catch (err) { toast.error('Failed to copy code.'); }
    };

    const handleRegenerate = async (id: string) => {
        try {
            const res = await guestService.generateCode(id);
            toast.success(`New code: ${res.checkInCode}`);
            onRefresh();
        } catch (err) { toast.error('Failed to regenerate code.'); }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                        <th className="p-4 text-sm font-semibold text-gray-600">Guest Info</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">Stay Duration</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">Status</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">Check-in Code</th>
                        <th className="p-4 text-sm font-semibold text-gray-600 text-right">Action</th>
                    </tr>
                </thead>
                <tbody>
                    {guests.length === 0 ? <tr><td colSpan={5} className="p-8 text-center text-sm text-gray-500">No guests found.</td></tr> : guests.map(u => {
                        const status = getGuestStatus(u);
                        const statusColor = status === 'Active' ? 'bg-green-100 text-green-700' : status === 'Future' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500';
                        return (
                            <tr key={u.id || u.roomNumber} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                                <td className="p-4"><div className="font-bold text-gray-800">{u.lastName}</div><div className="text-xs text-gray-500">Room: {u.roomNumber}</div><div className="text-[10px] text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded w-fit mt-1 border border-emerald-100">{u.villaType} • {u.language || 'English'}</div></td>
                                <td className="p-4 text-xs text-gray-600"><div>In: {u.checkIn ? new Date(u.checkIn).toLocaleDateString() : 'N/A'}</div><div>Out: {u.checkOut ? new Date(u.checkOut).toLocaleDateString() : 'N/A'}</div></td>
                                <td className="p-4"><span className={`px-2 py-1 rounded text-xs font-bold ${statusColor}`}>{status}</span></td>
                                <td className="p-4">
                                    {u.checkInCode && u.id ? (
                                        <div className="flex items-center gap-2">
                                            <code className="text-xs font-mono bg-gray-100 text-gray-800 px-2 py-1 rounded border border-gray-300 cursor-pointer select-all" onClick={() => handleCopy(u.id!, u.checkInCode!)}>{u.checkInCode}</code>
                                            {copiedId === u.id ? <Check size={14} className="text-green-600" /> : <Copy size={14} className="text-gray-400 cursor-pointer" onClick={() => handleCopy(u.id!, u.checkInCode!)} />}
                                            <button onClick={() => handleRegenerate(u.id!)} className="text-emerald-600 p-1" title="Regenerate"><RefreshCw size={14} /></button>
                                        </div>
                                    ) : u.id ? <button onClick={() => handleRegenerate(u.id!)} className="text-xs text-emerald-600 px-2 py-1 border border-emerald-300 rounded">Generate Code</button> : <span className="text-xs text-gray-400">N/A</span>}
                                </td>
                                <td className="p-4 text-right flex justify-end gap-1"><button onClick={() => onEdit(u)} className="text-emerald-600 p-2 hover:bg-emerald-50 rounded-lg"><Pencil size={16} /></button>{u.id && <button onClick={() => onDelete(u.id!)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};
