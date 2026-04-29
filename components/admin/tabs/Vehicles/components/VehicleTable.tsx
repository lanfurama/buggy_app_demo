import React from 'react';
import { Car, CheckCircle, Wrench, XCircle, Edit, Users, Calendar, Gauge } from 'lucide-react';
import { Vehicle, DriverVehicleAssignment } from '../types';

interface VehicleTableProps {
    vehicles: Vehicle[];
    assignments: Map<string, DriverVehicleAssignment>;
    onEdit: (vehicle: Vehicle) => void;
}

const getStatusColor = (status: Vehicle['status']) => {
    switch (status) {
        case 'AVAILABLE': return 'bg-green-100 text-green-800 border-green-200';
        case 'IN_USE': return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'MAINTENANCE': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
        case 'OUT_OF_SERVICE': return 'bg-red-100 text-red-800 border-red-200';
        default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
};

export const VehicleTable: React.FC<VehicleTableProps> = ({ vehicles, assignments, onEdit }) => {
    if (vehicles.length === 0) {
        return (
            <div className="text-center py-12 bg-white border border-gray-200 rounded-xl">
                <Car className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No vehicles found matching your criteria</p>
            </div>
        );
    }

    return (
        <div className="space-y-2">
            {vehicles.map((v) => {
                const driverAssignment = assignments.get(String(v.id));
                const isAssigned = !!driverAssignment;
                
                return (
                    <div key={v.id} className="bg-white border border-gray-200 rounded-lg px-2.5 py-2 hover:shadow-sm transition-shadow">
                        <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0 flex-1 flex items-center gap-3">
                                <div className="flex-shrink-0 w-10 h-10 bg-gray-50 rounded flex items-center justify-center border border-gray-100">
                                    <Car className={`w-5 h-5 ${isAssigned ? 'text-blue-500' : 'text-gray-400'}`} />
                                </div>
                                
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <h3 className="font-bold text-sm text-gray-900 leading-tight truncate">{v.vehicle_number}</h3>
                                        <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${getStatusColor(v.status)}`}>
                                            {v.status.replace('_', ' ')}
                                        </div>
                                    </div>
                                    
                                    <div className="flex items-center gap-x-3 gap-y-0.5 mt-0.5 flex-wrap text-[11px] text-gray-500">
                                        <span className="font-medium text-gray-700">{v.vehicle_type}-seater {v.model}</span>
                                        <div className="flex items-center gap-1"><Users className="w-3 h-3" />{v.capacity}</div>
                                        {v.year_of_manufacture && <div className="flex items-center gap-1"><Calendar className="w-3 h-3" />{v.year_of_manufacture}</div>}
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${isAssigned ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-gray-50 text-gray-400 border border-gray-100'}`}>
                                    <Gauge className={`w-3.5 h-3.5 ${isAssigned ? 'text-blue-500' : 'text-gray-300'}`} />
                                    <span className="truncate max-w-[120px]">
                                        {isAssigned ? driverAssignment.driver_name : 'No Driver'}
                                    </span>
                                </div>
                                <button onClick={() => onEdit(v)} className="p-1 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 rounded transition-colors" title="Edit vehicle">
                                    <Edit className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};
