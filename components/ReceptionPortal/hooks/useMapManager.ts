import { useState, useRef, useEffect, useCallback } from 'react';
import { User, RideRequest, Location, BuggyStatus, UserRole } from '../../../types';
import { DriverViewMode, DriverFilter } from '../types';
import {
  resolveDriverCoordinates as resolveDriverCoordinatesUtil,
  getDriverLocation as getDriverLocationUtil,
} from '../utils/driverUtils';
import {
  resolveLocationCoordinates as resolveLocationCoordinatesUtil,
} from '../utils/locationUtils';

const escapeHtml = (str: string): string => {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(str));
  return div.innerHTML;
};

export function useMapManager(
  driverViewMode: DriverViewMode,
  driverFilter: DriverFilter,
  users: User[],
  rides: RideRequest[],
  resortCenter: Location,
  locations: Location[],
) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapInstance, setMapInstance] = useState<any>(null);
  const [markers, setMarkers] = useState<any[]>([]);
  const resortMarkerRef = useRef<any>(null);
  const [mapError, setMapError] = useState(
    !((import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY ||
      (import.meta as any).env?.VITE_API_KEY ||
      (typeof process !== 'undefined' && process.env?.API_KEY)),
  );

  const resolveLocationCoordinates = useCallback(
    (locationName: string) => resolveLocationCoordinatesUtil(locationName, locations),
    [locations],
  );

  const resolveDriverCoordinates = useCallback(
    (driver: User) => resolveDriverCoordinatesUtil(driver, rides, locations, resolveLocationCoordinates),
    [rides, locations, resolveLocationCoordinates],
  );

  const getDriverLocation = useCallback(
    (driver: User) => getDriverLocationUtil(driver, rides, locations),
    [rides, locations],
  );

  const initMap = useCallback(() => {
    if (!mapRef.current || !(window as any).google || mapError) return;

    try {
      const map = new (window as any).google.maps.Map(mapRef.current, {
        center: { lat: resortCenter.lat, lng: resortCenter.lng },
        zoom: 17,
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'off' }],
          },
        ],
      });
      setMapInstance(map);
    } catch (e) {
      console.error('Error initializing map constructor', e);
      setMapError(true);
    }
  }, [resortCenter, mapError]);

  // Google Maps script initialization
  useEffect(() => {
    if (driverViewMode === 'MAP' && !mapInstance && !mapError) {
      (window as any).gm_authFailure = () => {
        console.error('Google Maps Authentication Error. Falling back to static map.');
        setMapError(true);
        setMapInstance(null);
      };

      if ((window as any).google && (window as any).google.maps) {
        initMap();
        return;
      }

      if (!document.querySelector('script[src*="maps.googleapis.com/maps/api/js"]')) {
        const script = document.createElement('script');
        const apiKey = (typeof process !== 'undefined' && process.env?.API_KEY) || '';
        script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&loading=async&callback=initGoogleMapReception&v=weekly`;
        script.async = true;
        script.defer = true;

        script.onerror = () => {
          console.error('Failed to load Google Maps script.');
          setMapError(true);
        };

        (window as any).initGoogleMapReception = () => {
          initMap();
        };

        document.head.appendChild(script);
      }
    }
  }, [driverViewMode, mapError, initMap, mapInstance]);

  // Update Markers on Map
  useEffect(() => {
    if (mapInstance && driverViewMode === 'MAP' && (window as any).google && !mapError) {
      markers.forEach((m) => m.setMap(null));
      const newMarkers: any[] = [];

      const driverUsers = users.filter((u) => u.role === UserRole.DRIVER);
      const activeRides = rides.filter(
        (r) =>
          r.status === BuggyStatus.ASSIGNED ||
          r.status === BuggyStatus.ARRIVING ||
          r.status === BuggyStatus.ON_TRIP,
      );
      const completedRides = rides.filter((r) => r.status === BuggyStatus.COMPLETED);

      const filteredDrivers = driverUsers.filter((driver) => {
        const driverIdStr = driver.id ? String(driver.id) : '';
        const hasActiveRide = activeRides.some((r) => {
          const rideDriverId = r.driverId ? String(r.driverId) : '';
          return rideDriverId === driverIdStr;
        });

        const isOnline = driver.updatedAt && Date.now() - driver.updatedAt < 30000;
        if (!isOnline && !hasActiveRide) return false;

        if (driverFilter === 'ALL') return true;
        if (driverFilter === 'AVAILABLE' && !hasActiveRide) return true;
        if (driverFilter === 'BUSY' && hasActiveRide) return true;
        return false;
      });

      filteredDrivers.forEach((driver) => {
        const coords = resolveDriverCoordinates(driver);
        const driverIdStr = driver.id ? String(driver.id) : '';
        const activeRide = activeRides.find((r) => {
          const rideDriverId = r.driverId ? String(r.driverId) : '';
          return rideDriverId === driverIdStr;
        });

        let infoContent = '';
        if (activeRide) {
          infoContent = `
            <div style="color: #1f2937; padding: 4px; max-width: 200px;">
              <strong style="font-size: 14px; color: #d97706;">${escapeHtml(driver.lastName || 'Unknown')} (Busy)</strong>
              <hr style="margin: 4px 0; border: 0; border-top: 1px solid #eee;"/>
              <div style="font-size: 12px;">
                <strong>Trip:</strong> Room ${escapeHtml(String(activeRide.roomNumber))}<br/>
                <span style="color: #6b7280;">${escapeHtml(activeRide.pickup || '')} &rarr; ${escapeHtml(activeRide.destination || '')}</span>
              </div>
            </div>
          `;
        } else {
          const lastRide = completedRides
            .filter((r) => {
              const rideDriverId = r.driverId ? String(r.driverId) : '';
              return rideDriverId === driverIdStr;
            })
            .sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0))[0];

          let timeSinceStr = 'No recent trips';
          if (lastRide && lastRide.completedAt) {
            const diffMins = Math.floor((Date.now() - lastRide.completedAt) / 60000);
            timeSinceStr = diffMins === 0 ? 'Just now' : `${diffMins} mins ago`;
          }

          const locationName = getDriverLocation(driver);
          let gpsInfo = '';
          if (driver.currentLat !== undefined && driver.currentLng !== undefined) {
            gpsInfo = `<br/><strong>GPS:</strong> ${driver.currentLat.toFixed(6)}, ${driver.currentLng.toFixed(6)}`;
            if (driver.locationUpdatedAt) {
              const locationAge = Math.floor((Date.now() - driver.locationUpdatedAt) / 60000);
              gpsInfo += ` <span style="color: ${locationAge > 5 ? '#ef4444' : '#10b981'}; font-size: 10px;">(${locationAge}m ago)</span>`;
            }
          }

          infoContent = `
            <div style="color: #1f2937; padding: 6px; max-width: 220px;">
              <strong style="font-size: 14px; color: #059669;">${escapeHtml(driver.lastName || 'Unknown')} (Available)</strong>
              <hr style="margin: 4px 0; border: 0; border-top: 1px solid #eee;"/>
              <div style="font-size: 11px; color: #6b7280;">
                <strong>Idle:</strong> ${escapeHtml(timeSinceStr)}<br/>
                <strong>Location:</strong> ${escapeHtml(locationName)}${gpsInfo}
              </div>
            </div>
          `;
        }

        const hasActiveRide = !!activeRide;
        const color = hasActiveRide ? '#f97316' : '#10b981';
        const svgIcon = {
          url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
              <path fill="${color}" stroke="white" stroke-width="2" d="M20,0 C28.28,0 35,6.72 35,15 C35,25 20,40 20,40 C20,40 5,25 5,15 C5,6.72 11.72,0 20,0 Z"></path>
              <circle cx="20" cy="15" r="10" fill="white" />
              <path transform="translate(12, 9) scale(0.7)" fill="${color}" d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2a2 2 0 0 0 4 0h3a2 2 0 0 0 4 0h3zm-3-6l1.3 2.5c.1.2.1.5.1.8v.7H6v-.7c0-.3 0-.6.2-.8L7.5 11h8.5z" />
            </svg>
          `)}`,
          scaledSize: new (window as any).google.maps.Size(40, 40),
          anchor: new (window as any).google.maps.Point(20, 40),
          labelOrigin: new (window as any).google.maps.Point(20, -10),
        };

        const marker = new (window as any).google.maps.Marker({
          position: coords,
          map: mapInstance,
          icon: svgIcon,
          label: {
            text: driver.lastName || 'Driver',
            color: '#374151',
            fontWeight: 'bold',
            fontSize: '12px',
          },
        });

        const infoWindow = new (window as any).google.maps.InfoWindow({ content: infoContent });
        marker.addListener('click', () => infoWindow.open(mapInstance, marker));
        marker.addListener('mouseover', () => infoWindow.open(mapInstance, marker));
        newMarkers.push(marker);
      });

      setMarkers(newMarkers);

      if (newMarkers.length > 0 && mapInstance) {
        const bounds = new (window as any).google.maps.LatLngBounds();
        filteredDrivers.forEach((driver) => {
          const coords = resolveDriverCoordinates(driver);
          bounds.extend(coords);
        });
        mapInstance.fitBounds(bounds);
        if (mapInstance.getZoom() && mapInstance.getZoom() > 18) {
          mapInstance.setZoom(18);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users, rides, mapInstance, driverViewMode, mapError, driverFilter]);

  // Update Resort Center Marker on Map
  useEffect(() => {
    if (mapInstance && (window as any).google && !mapError) {
      if (resortMarkerRef.current) {
        resortMarkerRef.current.setMap(null);
      }

      const marker = new (window as any).google.maps.Marker({
        position: { lat: resortCenter.lat, lng: resortCenter.lng },
        map: mapInstance,
        icon: {
          path: (window as any).google.maps.SymbolPath.CIRCLE,
          scale: 6,
          fillColor: '#1d4ed8',
          fillOpacity: 1,
          strokeWeight: 2,
          strokeColor: 'white',
        },
        label: {
          text: resortCenter.name,
          color: 'white',
          fontWeight: 'bold',
          fontSize: '12px',
          className: 'bg-blue-600 px-2 py-1 rounded shadow-md border-2 border-white mb-8',
        },
        zIndex: 100,
      });

      resortMarkerRef.current = marker;
      mapInstance.setCenter({ lat: resortCenter.lat, lng: resortCenter.lng });
    }
  }, [resortCenter, mapInstance, mapError]);

  // Cleanup markers and map on unmount
  useEffect(() => {
    return () => {
      markers.forEach((m) => m.setMap?.(null));
      if (resortMarkerRef.current) {
        resortMarkerRef.current.setMap?.(null);
        resortMarkerRef.current = null;
      }
      // Clean up global callbacks
      delete (window as any).initGoogleMapReception;
      delete (window as any).gm_authFailure;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { mapRef, mapInstance, mapError };
}
