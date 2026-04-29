import React from 'react';
import { useOutletContext } from 'react-router-dom';
import { AdminOutletContext } from '../../constants';
import { useLocations } from './hooks/useLocations';
import { LocationFilters } from './components/LocationFilters';
import { LocationTable } from './components/LocationTable';
import { LocationForm } from './components/LocationForm';
import { useSuperAdminAuth } from '../../../../contexts/SuperAdminContext';

export const LocationsTab: React.FC = () => {
    const { data, refreshData } = useOutletContext<AdminOutletContext>();
    const locations = data.locations;
    const onRefresh = () => refreshData('locations');

    const { requireSuperAdmin } = useSuperAdminAuth();
    const {
        locationFilter, setLocationFilter, locationSearch, setLocationSearch,
        showLocationForm, openForm, closeForm, newLocation, setNewLocation,
        isSaving, isRefreshing, isCapturingGps, gpsError,
        filteredLocations, handleRefresh, handleSave, captureGpsCoords,
        editingLocation
    } = useLocations(locations, onRefresh);

    return (
        <div className="space-y-6">
            <LocationFilters
                search={locationSearch}
                onSearchChange={setLocationSearch}
                filter={locationFilter}
                onFilterChange={setLocationFilter}
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
                onAddClick={() => openForm()}
                totalCount={locations.length}
                facilityCount={locations.filter(l => l.type === 'FACILITY').length}
                villaCount={locations.filter(l => l.type === 'VILLA').length}
            />

            <LocationTable
                locations={filteredLocations}
                onEdit={openForm}
            />

            {showLocationForm && (
                <LocationForm
                    formData={newLocation}
                    onChange={setNewLocation}
                    onSave={() => requireSuperAdmin(handleSave)}
                    onCancel={closeForm}
                    isSaving={isSaving}
                    isCapturingGps={isCapturingGps}
                    gpsError={gpsError}
                    onCaptureGps={captureGpsCoords}
                    isEdit={!!editingLocation}
                />
            )}
        </div>
    );
};
