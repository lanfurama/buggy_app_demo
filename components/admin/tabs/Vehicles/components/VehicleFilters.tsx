import React from 'react';
import { Search } from 'lucide-react';

interface VehicleFiltersProps {
    searchTerm: string;
    onSearchChange: (val: string) => void;
    statusFilter: string;
    onStatusChange: (val: string) => void;
    typeFilter: string;
    onTypeChange: (val: string) => void;
    vehicleTypes: string[];
}

export const VehicleFilters: React.FC<VehicleFiltersProps> = ({
    searchTerm, onSearchChange, statusFilter, onStatusChange, typeFilter, onTypeChange, vehicleTypes
}) => {
    return (
        <div className="flex flex-col sm:flex-row gap-2 p-2.5 bg-gray-50 rounded-lg border border-gray-100">
            <div className="flex-1">
                <div className="relative">
                    <Search className="w-4 h-4 absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search vehicles..."
                        value={searchTerm}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                    />
                </div>
            </div>
            <select
                value={statusFilter}
                onChange={(e) => onStatusChange(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-white"
            >
                <option value="ALL">All Status</option>
                <option value="AVAILABLE">Available</option>
                <option value="IN_USE">In Use</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="OUT_OF_SERVICE">Out of Service</option>
            </select>
            <select
                value={typeFilter}
                onChange={(e) => onTypeChange(e.target.value)}
                className="px-2 py-1.5 border border-gray-300 rounded-md text-sm focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-white"
            >
                <option value="ALL">All Types</option>
                {vehicleTypes.map(type => (
                    <option key={type} value={type}>{type}-seater</option>
                ))}
            </select>
        </div>
    );
};
