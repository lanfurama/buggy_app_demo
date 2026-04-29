import { useState, useEffect, useCallback } from 'react';
import {
  getRides,
  getRidesSync,
  getUsers,
  getUsersSync,
  getLocations,
  getServiceRequests,
  getActiveResortUiConfig,
} from '../../../services/dataService';
import { useAdaptivePolling } from '../../../hooks/useAdaptivePolling';
import { RideRequest, User, Location, ServiceRequest } from '../../../types';
import { RESORT_CENTER } from '../../../constants';
import { FleetConfig } from '../types';

export function useFleetData() {
  const [rides, setRides] = useState<RideRequest[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [serviceRequests, setServiceRequests] = useState<ServiceRequest[]>([]);
  const [resortCenter, setResortCenter] = useState<Location>(RESORT_CENTER);

  // Load initial data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [ridesData, usersData, locationsData, servicesData, activeUiConfig] =
          await Promise.all([
            getRides().catch(() => getRidesSync()),
            getUsers().catch(() => getUsersSync()),
            getLocations().catch(() => []),
            getServiceRequests().catch(() => []),
            getActiveResortUiConfig().catch(() => null),
          ]);
        setRides(ridesData);
        setUsers(usersData);
        setLocations(locationsData);
        setServiceRequests(servicesData);

        if (activeUiConfig && activeUiConfig.coordinates) {
          setResortCenter({
            lat: activeUiConfig.coordinates.lat,
            lng: activeUiConfig.coordinates.lng,
            name: activeUiConfig.resort_full_name || activeUiConfig.resort_name,
          } as any);
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      }
    };

    loadData();
  }, []);

  // Auto-refresh rides, users, and service requests
  const refreshData = useCallback(async () => {
    try {
      const [refreshedRides, refreshedUsers, refreshedServices] =
        await Promise.all([
          getRides().catch(() => getRidesSync()),
          getUsers().catch(() => getUsersSync()),
          getServiceRequests().catch(() => []),
        ]);

      setRides(refreshedRides);
      setUsers(refreshedUsers);
      setServiceRequests(refreshedServices);
    } catch (error) {
      console.error('Failed to auto-refresh data:', error);
    }
  }, []);

  useAdaptivePolling(refreshData, {
    activeInterval: 3000,
    idleInterval: 10000,
    backgroundInterval: 60000,
    enabled: true,
  });

  return {
    rides,
    setRides,
    users,
    setUsers,
    locations,
    serviceRequests,
    setServiceRequests,
    resortCenter,
    refreshData,
  };
}
