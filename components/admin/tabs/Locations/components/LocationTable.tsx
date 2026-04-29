import React from 'react';
import { MapPin, Pencil } from 'lucide-react';
import { Location } from '../../../../../types';
import { getLocalizedField } from '../../../../../utils/i18nUtils';

interface LocationTableProps {
    locations: Location[];
    onEdit: (loc: Location) => void;
}

export const LocationTable: React.FC<LocationTableProps> = ({ locations, onEdit }) => {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100/50 border-b border-gray-200">
                        <tr>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider hidden md:table-cell">Coordinates</th>
                            <th className="px-6 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {locations.length === 0 ? (
                            <tr>
                                <td colSpan={3} className="px-6 py-12 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center">
                                            <MapPin className="w-8 h-8 text-gray-400" />
                                        </div>
                                        <p className="text-gray-500 font-medium">No locations found</p>
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            locations.map((loc) => (
                                <tr key={loc.id || loc.name} className="bg-white">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-2 h-2 rounded-full ${loc.type === 'VILLA' ? 'bg-purple-500' : loc.type === 'FACILITY' ? 'bg-blue-500' : 'bg-amber-500'}`}></div>
                                            <div>
                                                <div className="font-semibold text-gray-900">{getLocalizedField(loc.name, 'en')}</div>
                                                <div className="md:hidden text-xs text-gray-500 mt-1 font-mono">{loc.lat}, {loc.lng}</div>
                                                <div className="md:hidden mt-1">
                                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${loc.type === 'VILLA' ? 'bg-purple-100 text-purple-700' : loc.type === 'FACILITY' ? 'bg-blue-100 text-blue-700' : 'bg-amber-100 text-amber-700'}`}>
                                                        {loc.type === 'VILLA' ? 'Villa' : loc.type === 'FACILITY' ? 'Public Area' : 'Restaurant'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm font-mono text-gray-600 hidden md:table-cell">
                                        <div className="flex items-center gap-2">
                                            <span className="text-gray-400">Lat:</span>
                                            <span className="font-semibold">{loc.lat}</span>
                                            <span className="text-gray-300 mx-2">|</span>
                                            <span className="text-gray-400">Lng:</span>
                                            <span className="font-semibold">{loc.lng}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <button onClick={() => onEdit(loc)} className="p-2.5 text-emerald-600 bg-emerald-50/50 rounded-lg hover:bg-emerald-100 transition-colors">
                                            <Pencil size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
