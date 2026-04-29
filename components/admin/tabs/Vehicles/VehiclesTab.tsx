import React from 'react';
import { RefreshCw, Plus } from 'lucide-react';
import { useVehicles } from './hooks/useVehicles';
import { VehicleStats } from './components/VehicleStats';
import { VehicleFilters } from './components/VehicleFilters';
import { VehicleTable } from './components/VehicleTable';
import { VehicleForm } from './components/VehicleForm';
import { useSuperAdminAuth } from '../../../../contexts/SuperAdminContext';

export const VehiclesTab: React.FC = () => {
    const { requireSuperAdmin } = useSuperAdminAuth();
    const {
        loading, searchTerm, setSearchTerm, statusFilter, setStatusFilter,
        typeFilter, setTypeFilter, showAddForm, setShowAddForm, editingVehicle,
        formData, setFormData, fetchData, filteredVehicles, vehicleTypes,
        statusCounts, assignmentByVehicleId, resetForm, handleSave, handleEdit
    } = useVehicles();

    const handleRefreshAll = async () => {
        await fetchData();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <RefreshCw className="w-8 h-8 animate-spin text-emerald-600" />
                <span className="ml-2 text-lg font-medium text-gray-600">Loading vehicles...</span>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                    <h1 className="text-xl font-bold text-gray-900 leading-tight">Buggy Fleet</h1>
                    <p className="text-xs text-gray-500">Manage shuttle vehicle inventory</p>
                </div>
                <div className="flex gap-2">
                    <button onClick={handleRefreshAll} className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm rounded-lg transition-colors border border-gray-200">
                        <RefreshCw className="w-3.5 h-3.5" /> Refresh
                    </button>
                    <button onClick={() => setShowAddForm(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm rounded-lg transition-colors shadow-sm font-medium">
                        <Plus className="w-3.5 h-3.5" /> Add Vehicle
                    </button>
                </div>
            </div>

            <VehicleStats counts={statusCounts} />
            
            <VehicleFilters
                searchTerm={searchTerm} onSearchChange={setSearchTerm}
                statusFilter={statusFilter} onStatusChange={setStatusFilter}
                typeFilter={typeFilter} onTypeChange={setTypeFilter}
                vehicleTypes={vehicleTypes}
            />

            <VehicleTable
                vehicles={filteredVehicles}
                assignments={assignmentByVehicleId}
                onEdit={handleEdit}
            />

            {showAddForm && (
                <VehicleForm
                    formData={formData} onChange={setFormData}
                    onSave={() => requireSuperAdmin(handleSave)} onCancel={resetForm}
                    isEdit={!!editingVehicle}
                />
            )}
        </div>
    );
};
