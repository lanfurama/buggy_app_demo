import React, { useEffect, useRef, useState, useCallback } from 'react';
import { LocateFixed } from 'lucide-react';
import { useTranslation } from '../../contexts/LanguageContext';

export interface MapStop {
    lat: number;
    lng: number;
    label: string;
    type: 'PICKUP' | 'DROPOFF';
    status: 'done' | 'current' | 'future';
}

interface DriverNavigationMapProps {
    driverLocation: { lat: number; lng: number } | null;
    pickupLocation: { lat: number; lng: number } | null;
    destinationLocation?: { lat: number; lng: number } | null;
    pickupName?: string;
    destinationName?: string;
    status: string;
    stops?: MapStop[];
}

declare global {
    interface Window {
        L: any;
        __leafletLoading?: Promise<void>;
    }
}

// Singleton Leaflet loader — shared across all map instances, loads only once
function loadLeafletOnce(): Promise<void> {
    if (window.L) return Promise.resolve();
    if (window.__leafletLoading) return window.__leafletLoading;

    window.__leafletLoading = new Promise<void>((resolve) => {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);

        const script = document.createElement('script');
        script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => {
            console.error('Failed to load Leaflet from CDN');
            window.__leafletLoading = undefined; // allow retry on next call
            resolve();
        };
        document.body.appendChild(script);
    });

    return window.__leafletLoading;
}

// Preload hint — browser starts fetching before component mounts
if (typeof document !== 'undefined' && !window.L) {
    const preloadLink = document.createElement('link');
    preloadLink.rel = 'preload';
    preloadLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    preloadLink.as = 'script';
    document.head.appendChild(preloadLink);
}

// Helper to validate coordinates
const isValidCoords = (coords: any): coords is { lat: number; lng: number } => {
    return coords &&
        typeof coords.lat === 'number' && !isNaN(coords.lat) &&
        typeof coords.lng === 'number' && !isNaN(coords.lng);
};

const DriverNavigationMapInner: React.FC<DriverNavigationMapProps> = ({
    driverLocation,
    pickupLocation,
    destinationLocation,
    pickupName,
    destinationName,
    status,
    stops
}) => {
    const { t } = useTranslation();
    const tRef = useRef(t);
    tRef.current = t;

    const mapRef = useRef<HTMLDivElement>(null);
    const leafletMap = useRef<any>(null);
    const markersLayer = useRef<any>(null);
    const routeLayer = useRef<any>(null);
    const driverMarkerRef = useRef<any>(null);
    const targetMarkerRef = useRef<any>(null);
    const stopMarkersRef = useRef<any[]>([]);
    const stopRouteLineRef = useRef<any>(null);
    const routeLineRef = useRef<any>(null);
    const prevTargetKeyRef = useRef<string>('');
    const hasFittedBoundsRef = useRef(false);
    const [isMapReady, setIsMapReady] = useState(false);

    // Initialize Leaflet map
    useEffect(() => {
        let cancelled = false;

        const initMap = () => {
            if (cancelled || !mapRef.current || leafletMap.current) return;

            // Inject ping keyframe once
            if (!document.getElementById('leaflet-ping-style')) {
                const style = document.createElement('style');
                style.id = 'leaflet-ping-style';
                style.textContent = `@keyframes leaflet-ping{0%{transform:scale(1);opacity:0.6}100%{transform:scale(2);opacity:0}}`;
                document.head.appendChild(style);
            }

            const L = window.L;
            const center: [number, number] = driverLocation
                ? [driverLocation.lat, driverLocation.lng]
                : [16.115, 108.28];

            leafletMap.current = L.map(mapRef.current, {
                zoomControl: false,
                attributionControl: false,
                preferCanvas: true, // Canvas renderer is faster than SVG for markers/polylines
            }).setView(center, 16);

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                maxZoom: 19,
                updateWhenZooming: false, // Don't load tiles mid-zoom animation
                updateWhenIdle: true,     // Load tiles only when movement stops
            }).addTo(leafletMap.current);

            L.control.zoom({ position: 'bottomright' }).addTo(leafletMap.current);

            markersLayer.current = L.layerGroup().addTo(leafletMap.current);
            routeLayer.current = L.layerGroup().addTo(leafletMap.current);

            setIsMapReady(true);
        };

        loadLeafletOnce().then(initMap);

        return () => {
            cancelled = true;
            if (leafletMap.current) {
                leafletMap.current.remove();
                leafletMap.current = null;
            }
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    // Recenter helper
    const handleRecenter = useCallback(() => {
        if (driverLocation && leafletMap.current) {
            leafletMap.current.setView([driverLocation.lat, driverLocation.lng], 18);
        }
    }, [driverLocation]);

    // Update markers and route — use setLatLng to avoid flicker
    useEffect(() => {
        if (!isMapReady || !window.L || !leafletMap.current) return;

        const L = window.L;
        const isOnTrip = status === 'ON_TRIP';

        // For merged trips with stops, derive target from current stop
        const currentStop = stops?.find(s => s.status === 'current');
        const targetLocation = currentStop
            ? { lat: currentStop.lat, lng: currentStop.lng }
            : (isOnTrip ? destinationLocation : pickupLocation);
        const targetName = currentStop
            ? currentStop.label
            : (isOnTrip ? destinationName : pickupName);

        // --- Driver Marker: create once, then update position ---
        if (isValidCoords(driverLocation)) {
            if (driverMarkerRef.current) {
                driverMarkerRef.current.setLatLng([driverLocation.lat, driverLocation.lng]);
            } else {
                const driverIcon = L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div style="display:flex;flex-direction:column;align-items:center;">
                        <div style="width:36px;height:36px;background:#2563eb;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;position:relative;">
                            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>
                            <div style="position:absolute;inset:-4px;border-radius:50%;border:2px solid #2563eb;opacity:0.5;animation:leaflet-ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></div>
                        </div>
                        <div style="margin-top:2px;padding:1px 6px;background:#2563eb;color:white;border-radius:4px;font-size:9px;font-weight:800;letter-spacing:0.5px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,0.2);">${t('driver_you')}</div>
                    </div>`,
                    iconSize: [36, 52],
                    iconAnchor: [18, 18]
                });
                driverMarkerRef.current = L.marker([driverLocation.lat, driverLocation.lng], { icon: driverIcon })
                    .addTo(markersLayer.current);
            }
        } else if (driverMarkerRef.current) {
            markersLayer.current.removeLayer(driverMarkerRef.current);
            driverMarkerRef.current = null;
        }

        // --- Target Marker: rebuild when target or stops change (progress advance) ---
        const stopsKey = stops ? stops.map(s => `${s.status}`).join(',') : '';
        const targetKey = `${isOnTrip}-${targetLocation?.lat}-${targetLocation?.lng}-${stopsKey}`;
        if (targetKey !== prevTargetKeyRef.current) {
            prevTargetKeyRef.current = targetKey;
            if (targetMarkerRef.current) {
                markersLayer.current.removeLayer(targetMarkerRef.current);
                targetMarkerRef.current = null;
            }
            if (isValidCoords(targetLocation)) {
                const t = tRef.current;
                const pinColor = isOnTrip ? '#059669' : '#d97706';
                const pinLabel = isOnTrip ? t('destination') : t('pickup_point');
                const displayName = targetName || pinLabel;
                const targetIcon = L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div style="display:flex;flex-direction:column;align-items:center;">
                        <div style="padding:4px 8px;background:${pinColor};color:white;border-radius:6px;font-size:10px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);max-width:140px;overflow:hidden;text-overflow:ellipsis;text-align:center;line-height:1.3;">
                            <div style="font-size:8px;opacity:0.85;text-transform:uppercase;letter-spacing:0.5px;">${pinLabel}</div>
                            <div>${displayName}</div>
                        </div>
                        <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:6px solid ${pinColor};"></div>
                        <div style="width:8px;height:8px;background:${pinColor};border-radius:50%;border:2px solid white;box-shadow:0 1px 3px rgba(0,0,0,0.3);margin-top:-2px;"></div>
                    </div>`,
                    iconSize: [140, 60],
                    iconAnchor: [70, 60]
                });
                targetMarkerRef.current = L.marker([targetLocation.lat, targetLocation.lng], { icon: targetIcon })
                    .bindPopup(`<b>${isOnTrip ? t('destination') : t('pickup_point')}</b><br>${targetName}`)
                    .addTo(markersLayer.current);
            }
            hasFittedBoundsRef.current = false;
        }

        // --- Route line: update endpoints smoothly (skip if stops provided — full route drawn separately) ---
        if (!stops?.length && isValidCoords(driverLocation) && isValidCoords(targetLocation)) {
            try {
                const latLngs = [
                    [driverLocation.lat, driverLocation.lng],
                    [targetLocation.lat, targetLocation.lng]
                ];
                if (routeLineRef.current) {
                    routeLineRef.current.setLatLngs(latLngs);
                    routeLineRef.current.setStyle({ color: isOnTrip ? '#059669' : '#d97706' });
                } else {
                    routeLineRef.current = L.polyline(latLngs, {
                        color: isOnTrip ? '#059669' : '#d97706',
                        weight: 4,
                        opacity: 0.6,
                        dashArray: '10, 10'
                    }).addTo(routeLayer.current);
                }
            } catch (err) {
                console.warn('Leaflet polyline error:', err);
            }
        } else if (routeLineRef.current) {
            routeLayer.current.removeLayer(routeLineRef.current);
            routeLineRef.current = null;
        }

        // --- Stop markers for merged trips ---
        for (const m of stopMarkersRef.current) {
            markersLayer.current.removeLayer(m);
        }
        stopMarkersRef.current = [];

        if (stops && stops.length > 0) {
            for (const stop of stops) {
                if (!isValidCoords({ lat: stop.lat, lng: stop.lng })) continue;
                // Skip current stop — it's already shown as the main target marker
                if (stop.status === 'current') continue;

                const isDone = stop.status === 'done';
                // Skip done stops — don't clutter the map with completed markers
                if (isDone) continue;

                const isPickup = stop.type === 'PICKUP';
                const color = isPickup ? '#3b82f6' : '#10b981';

                const stopIcon = L.divIcon({
                    className: 'custom-div-icon',
                    html: `<div style="display:flex;flex-direction:column;align-items:center;opacity:0.8">
                        <div style="padding:2px 6px;background:${color};color:white;border-radius:4px;font-size:9px;font-weight:700;white-space:nowrap;box-shadow:0 1px 4px rgba(0,0,0,0.2);max-width:120px;overflow:hidden;text-overflow:ellipsis;text-align:center;">
                            ${stop.label}
                        </div>
                        <div style="width:6px;height:6px;background:${color};border-radius:50%;border:2px solid white;box-shadow:0 1px 2px rgba(0,0,0,0.2);margin-top:2px;"></div>
                    </div>`,
                    iconSize: [120, 30],
                    iconAnchor: [60, 30]
                });
                const marker = L.marker([stop.lat, stop.lng], { icon: stopIcon })
                    .addTo(markersLayer.current);
                stopMarkersRef.current.push(marker);
            }
        }

        // --- Route polyline connecting all stops in order ---
        if (stopRouteLineRef.current) {
            routeLayer.current.removeLayer(stopRouteLineRef.current);
            stopRouteLineRef.current = null;
        }
        if (stops && stops.length >= 2) {
            const routePoints: [number, number][] = [];
            // Start from driver if available
            if (isValidCoords(driverLocation)) {
                routePoints.push([driverLocation.lat, driverLocation.lng]);
            }
            // Add all stops in order
            for (const s of stops) {
                if (isValidCoords({ lat: s.lat, lng: s.lng })) {
                    routePoints.push([s.lat, s.lng]);
                }
            }
            if (routePoints.length >= 2) {
                stopRouteLineRef.current = L.polyline(routePoints, {
                    color: '#6366f1',
                    weight: 3,
                    opacity: 0.5,
                    dashArray: '8, 8',
                }).addTo(routeLayer.current);
            }
        }

        // --- Fit bounds: only on initial load or when target changes ---
        if (!hasFittedBoundsRef.current) {
            try {
                const points: [number, number][] = [];
                if (isValidCoords(driverLocation)) points.push([driverLocation.lat, driverLocation.lng]);
                if (isValidCoords(targetLocation)) points.push([targetLocation.lat, targetLocation.lng]);
                // Include all stops in bounds
                if (stops) {
                    for (const s of stops) {
                        if (isValidCoords(s)) points.push([s.lat, s.lng]);
                    }
                }

                if (points.length >= 2) {
                    const bounds = L.latLngBounds(points);
                    if (bounds.isValid()) {
                        leafletMap.current.fitBounds(bounds, { padding: [50, 50] });
                        hasFittedBoundsRef.current = true;
                    }
                } else if (points.length === 1) {
                    leafletMap.current.setView(points[0], 17);
                    hasFittedBoundsRef.current = true;
                }
            } catch (err) {
                console.warn('Leaflet bounds error:', err);
            }
        }
    }, [isMapReady, driverLocation, pickupLocation, destinationLocation, pickupName, destinationName, status, stops]);

    return (
        <div className="relative w-full h-[20vh] min-h-[112px] max-h-[168px] md:h-[25vh] md:min-h-[140px] md:max-h-[200px] rounded-xl overflow-hidden border-2 border-gray-200 shadow-inner group">
            {/* Loading skeleton shown until map is ready */}
            {!isMapReady && (
                <div className="absolute inset-0 z-[5] bg-gray-100 flex items-center justify-center animate-pulse">
                    <div className="flex flex-col items-center gap-2 text-gray-400">
                        <LocateFixed size={28} className="animate-spin" />
                        <span className="text-xs font-medium">{t('driver_map_loading')}</span>
                    </div>
                </div>
            )}

            <div ref={mapRef} className="w-full h-full z-0" />

            {/* Map Overlay Controls */}
            <div className="absolute top-3 left-3 z-[10]">
                <button
                    onClick={handleRecenter}
                    className="p-3 bg-white/90 backdrop-blur-sm rounded-lg shadow-md text-blue-600 hover:bg-white active:scale-95 transition-all border border-blue-100 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation"
                    title={tRef.current('driver_recenter')}
                >
                    <LocateFixed size={20} />
                </button>
            </div>

            {/* Legend — hidden on very small screens to reduce clutter */}
            <div className="absolute top-3 right-3 z-[10] bg-white/90 backdrop-blur-sm rounded-lg shadow-md border border-gray-200 px-2.5 py-2 hidden sm:flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-blue-600 border-2 border-white shadow-sm flex-shrink-0" />
                    <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">{t('driver_you')}</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className={`w-3 h-3 rounded-full border-2 border-white shadow-sm flex-shrink-0 ${status === 'ON_TRIP' ? 'bg-emerald-600' : 'bg-amber-500'}`} />
                    <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                        {status === 'ON_TRIP' ? t('destination') : t('pickup_point')}
                    </span>
                </div>
            </div>

            {/* Status Indicator */}
            <div className="absolute bottom-3 left-3 z-[10]">
                <div className={`px-3 py-1.5 rounded-full text-xs font-black uppercase tracking-widest shadow-lg flex items-center gap-2 backdrop-blur-md border ${
                    status === 'ON_TRIP'
                    ? 'bg-emerald-500/90 text-white border-emerald-400'
                    : 'bg-amber-500/90 text-white border-amber-400'
                }`}>
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    {status === 'ON_TRIP' ? tRef.current('en_route_label') : tRef.current('status_driver_arriving')}
                </div>
            </div>
        </div>
    );
};

// Memoize: only re-render when coordinates/status actually change
export const DriverNavigationMap = React.memo(DriverNavigationMapInner, (prev, next) => {
    return (
        prev.driverLocation?.lat === next.driverLocation?.lat &&
        prev.driverLocation?.lng === next.driverLocation?.lng &&
        prev.pickupLocation?.lat === next.pickupLocation?.lat &&
        prev.pickupLocation?.lng === next.pickupLocation?.lng &&
        prev.destinationLocation?.lat === next.destinationLocation?.lat &&
        prev.destinationLocation?.lng === next.destinationLocation?.lng &&
        prev.pickupName === next.pickupName &&
        prev.destinationName === next.destinationName &&
        prev.status === next.status &&
        prev.stops === next.stops
    );
});
