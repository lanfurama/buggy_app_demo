import { useState, useMemo } from 'react';
import { Location } from '../../../../../types';
import { useToast } from '../../../../../hooks/useToast';
import { useTranslation } from '../../../../../contexts/LanguageContext';
import { locationService } from '../services/locationService';
import { LocationFilterType, LocationFormState } from '../types';

export const useLocations = (locations: Location[], onRefresh: () => Promise<void>) => {
    const toast = useToast();
    const { t } = useTranslation();
    
    const [locationFilter, setLocationFilter] = useState<LocationFilterType>('ALL');
    const [locationSearch, setLocationSearch] = useState<string>('');
    const [editingLocation, setEditingLocation] = useState<Location | null>(null);
    const [showLocationForm, setShowLocationForm] = useState(false);
    const [newLocation, setNewLocation] = useState<LocationFormState>({ name: '', lat: 0, lng: 0, type: 'FACILITY' });
    const [isSaving, setIsSaving] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isCapturingGps, setIsCapturingGps] = useState(false);
    const [gpsError, setGpsError] = useState<string | null>(null);

    const captureGpsCoords = () => {
        if (!navigator.geolocation) {
            setGpsError('Geolocation is not supported by this browser.');
            return;
        }
        setIsCapturingGps(true);
        setGpsError(null);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setNewLocation(prev => ({ ...prev, lat: latitude, lng: longitude }));
                setIsCapturingGps(false);
            },
            (err) => {
                setGpsError(`GPS error: ${err.message}`);
                setIsCapturingGps(false);
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
        );
    };

    const handleRefresh = async () => {
        setIsRefreshing(true);
        try {
            await onRefresh();
        } finally {
            setIsRefreshing(false);
        }
    };

    const filteredLocations = useMemo(() => {
        return locations.filter(l => {
            const matchesType = locationFilter === 'ALL' || l.type === locationFilter;
            const matchesSearch = !locationSearch || l.name.toLowerCase().includes(locationSearch.toLowerCase());
            return matchesType && matchesSearch;
        });
    }, [locations, locationFilter, locationSearch]);

    const handleSave = async () => {
        if (!newLocation.name) {
            toast.error(t('admin_error_required'));
            return;
        }
        if (!newLocation.lat || !newLocation.lng) {
            toast.error(t('admin_error_invalid'));
            return;
        }
        setIsSaving(true);
        try {
            if (editingLocation && editingLocation.id) {
                await locationService.update(editingLocation.id, newLocation as Location);
                setEditingLocation(null);
                toast.success(`"${newLocation.name}" ${t('admin_success_updated')}`);
            } else {
                await locationService.add(newLocation as Location);
                toast.success(`"${newLocation.name}" ${t('admin_success_added')}`);
            }
            setNewLocation({ name: '', lat: 0, lng: 0, type: 'FACILITY' });
            setGpsError(null);
            setShowLocationForm(false);
            await onRefresh();
        } catch (error) {
            console.error('Failed to save location:', error);
            toast.error(t('admin_error_save'));
        } finally {
            setIsSaving(false);
        }
    };

    const openForm = (loc?: Location) => {
        if (loc) {
            setEditingLocation(loc);
            setNewLocation({
                name: loc.name,
                lat: loc.lat,
                lng: loc.lng,
                type: loc.type || 'FACILITY'
            });
        } else {
            setEditingLocation(null);
            setNewLocation({ name: '', lat: 0, lng: 0, type: 'FACILITY' });
        }
        setGpsError(null);
        setShowLocationForm(true);
    };

    const closeForm = () => {
        setShowLocationForm(false);
        setEditingLocation(null);
        setNewLocation({ name: '', lat: 0, lng: 0, type: 'FACILITY' });
        setGpsError(null);
    };

    return {
        locationFilter, setLocationFilter,
        locationSearch, setLocationSearch,
        showLocationForm, openForm, closeForm,
        newLocation, setNewLocation,
        isSaving, isRefreshing, isCapturingGps, gpsError,
        filteredLocations, handleRefresh, handleSave, captureGpsCoords,
        editingLocation
    };
};
