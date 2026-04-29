// Migrated from hooks/useBuggyBookingState.ts
// Local state: pickup, destination, guestCount, notes, location detection, dropdowns.
import { useState, useEffect, useRef } from 'react';
import type { Location } from '../../../../types';
import { getLocations } from '../../../../services/dataService';
import { useBuggyLocation } from './useBuggyLocation';

export const useBuggyBookingState = (roomNumber: string, hasActiveRide = false) => {
  const [pickup, setPickup] = useState(`Villa ${roomNumber}`);
  const [destination, setDestination] = useState('');
  const [guestCount, setGuestCount] = useState(1);
  const [notes, setNotes] = useState('');
  const [locations, setLocations] = useState<Location[]>([]);
  const [isLoadingLocations, setIsLoadingLocations] = useState(true);
  const [showGpsModal, setShowGpsModal] = useState(false);
  const [showPickupDropdown, setShowPickupDropdown] = useState(false);
  const [showDestinationDropdown, setShowDestinationDropdown] = useState(false);
  const [locationOverridden, setLocationOverridden] = useState(false);
  const detectionAttemptedRef = useRef(false);

  useEffect(() => {
    getLocations().then(setLocations).catch(() => {}).finally(() => setIsLoadingLocations(false));
  }, []);

  const { isDetecting, detectedLocation, error: geoError } = useBuggyLocation(
    locations,
    !hasActiveRide && !isLoadingLocations && locations.length > 0 && !detectionAttemptedRef.current,
  );

  const gpsDenied = !!geoError && geoError.code === 1; // PERMISSION_DENIED

  useEffect(() => {
    if (isDetecting) { setShowGpsModal(true); detectionAttemptedRef.current = true; }
    else if (detectedLocation) { setPickup(detectedLocation.name); setShowGpsModal(false); }
    else if (!isDetecting && detectionAttemptedRef.current && !gpsDenied) { setShowGpsModal(false); }
  }, [isDetecting, detectedLocation, gpsDenied]);

  return {
    pickup, setPickup, destination, setDestination,
    guestCount, setGuestCount, notes, setNotes,
    locations, isLoadingLocations,
    showGpsModal, setShowGpsModal, gpsDenied,
    showPickupDropdown, setShowPickupDropdown,
    showDestinationDropdown, setShowDestinationDropdown,
    isDetectingLocation: isDetecting && !locationOverridden,
    setLocationOverridden,
  };
};
