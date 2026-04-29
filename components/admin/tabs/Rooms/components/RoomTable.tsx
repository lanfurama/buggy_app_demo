import React from 'react';
import { Pencil } from 'lucide-react';
import { Room, RoomType } from '../../../../../types';

interface RoomTableProps {
    rooms: Room[];
    roomTypes: RoomType[];
    resortName: string;
    onEdit: (r: Room) => void;
}

export const RoomTable: React.FC<RoomTableProps> = ({ rooms, roomTypes, resortName, onEdit }) => {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                        <th className="p-4 text-sm font-semibold text-gray-600">Room #</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">Type</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">Management</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">Status</th>
                        <th className="p-4 text-sm font-semibold text-gray-600 text-right">Action</th>
                    </tr>
                </thead>
                <tbody>
                    {rooms.map((r) => {
                        const typeObj = roomTypes.find(rt => rt.id === r.typeId);
                        return (
                            <tr key={r.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                                <td className="p-4 font-bold text-gray-800">{r.number}</td>
                                <td className="p-4 text-sm text-gray-600">{typeObj?.name || 'Unknown Type'}</td>
                                <td className="p-4 text-sm text-gray-600">
                                    {r.managementType === 'OWNER_MANAGED' ? (
                                        <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded text-xs font-semibold border border-amber-100">Owner</span>
                                    ) : (
                                        <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded text-xs font-semibold border border-emerald-100">{resortName}</span>
                                    )}
                                </td>
                                <td className="p-4">
                                    <span className={`px-2 py-1 rounded text-[10px] font-bold ${r.status === 'Available' ? 'bg-green-100 text-green-700' : r.status === 'Occupied' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'}`}>
                                        {r.status || 'Available'}
                                    </span>
                                </td>
                                <td className="p-4 text-right">
                                    <button onClick={() => onEdit(r)} className="text-emerald-600 p-2 hover:bg-emerald-50 rounded-lg transition-colors" title="Edit"><Pencil size={16} /></button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};
