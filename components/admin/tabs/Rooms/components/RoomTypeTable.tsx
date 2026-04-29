import React from 'react';
import { Pencil } from 'lucide-react';
import { RoomType, Location } from '../../../../../types';

interface RoomTypeTableProps {
    roomTypes: RoomType[];
    locations: Location[];
    onEdit: (rt: RoomType) => void;
}

export const RoomTypeTable: React.FC<RoomTypeTableProps> = ({ roomTypes, locations, onEdit }) => {
    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto">
            <table className="w-full text-left">
                <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                        <th className="p-4 text-sm font-semibold text-gray-600">Type Name</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">Linked Location</th>
                        <th className="p-4 text-sm font-semibold text-gray-600">VIP Status</th>
                        <th className="p-4 text-sm font-semibold text-gray-600 text-right">Action</th>
                    </tr>
                </thead>
                <tbody>
                    {roomTypes.map((rt) => {
                        const linkedLoc = rt.locationId ? locations.find(l => String(l.id) === String(rt.locationId)) : null;
                        return (
                            <tr key={rt.id} className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors">
                                <td className="p-4">
                                    <div className="font-bold text-gray-800">{rt.name}</div>
                                    <div className="text-xs text-gray-500">{rt.description}</div>
                                </td>
                                <td className="p-4">
                                    {linkedLoc ? (
                                        <span className="flex items-center text-sm text-emerald-600">{linkedLoc.name}</span>
                                    ) : (
                                        <span className="text-sm text-gray-400 italic">Unlinked</span>
                                    )}
                                </td>
                                <td className="p-4 text-sm text-gray-600">
                                    {rt.isVIP ? (
                                        <span className="text-amber-600 bg-amber-50 px-2 py-0.5 rounded text-xs font-semibold border border-amber-100">VIP</span>
                                    ) : (
                                        <span className="text-gray-400 text-xs">Standard</span>
                                    )}
                                </td>
                                <td className="p-4 text-right">
                                    <button onClick={() => onEdit(rt)} className="text-emerald-600 p-2 hover:bg-emerald-50 rounded-lg transition-colors" title="Edit"><Pencil size={16} /></button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
};
