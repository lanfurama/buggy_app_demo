import React, { useEffect, useRef } from 'react';
import { User, RideRequest, BuggyStatus, Location as AppLocation } from '../../types';
import { RESORT_CENTER } from '../../constants';
import { useTranslation } from '../../contexts/LanguageContext';

interface LeafletFallbackMapProps {
    users: User[];
    rides: RideRequest[];
    resolveDriverCoordinates: (driver: User) => { lat: number; lng: number };
    driverFilter: 'ALL' | 'AVAILABLE' | 'BUSY';
    resortCenter: AppLocation;
}

declare global {
    interface Window {
        L: any;
    }
}

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

function loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[src="${src}"]`);
        if (existing) {
            // Script tag exists — wait until window.L is available (it may still be parsing)
            let attempts = 0;
            const MAX_ATTEMPTS = 200; // 10 seconds max (200 * 50ms)
            const wait = () => {
                if (window.L) { resolve(); return; }
                attempts++;
                if (attempts >= MAX_ATTEMPTS) {
                    reject(new Error(`Leaflet failed to load after ${MAX_ATTEMPTS * 50}ms`));
                    return;
                }
                setTimeout(wait, 50);
            };
            wait();
            return;
        }
        const script = document.createElement('script');
        script.src = src;
        script.onload = () => resolve();
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

function loadCSS(href: string): void {
    if (!document.querySelector(`link[href="${href}"]`)) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        document.head.appendChild(link);
    }
}

const makeBuggyIcon = (color: string, L: any) => L.divIcon({
    html: `
        <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
            <path fill="${color}" stroke="white" stroke-width="2"
                d="M18,1 C26.28,1 33,7.72 33,16 C33,26 18,43 18,43 C18,43 3,26 3,16 C3,7.72 9.72,1 18,1 Z"/>
            <circle cx="18" cy="16" r="10" fill="white"/>
            <g transform="translate(10,10) scale(0.65)">
                <path fill="${color}" d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10
                    s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9
                    A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2a2 2 0 0 0 4 0h3a2 2 0 0 0 4 0h3z
                    m-3-6l1.3 2.5c.1.2.1.5.1.8v.7H6v-.7c0-.3 0-.6.2-.8L7.5 11h8.5z"/>
            </g>
        </svg>`,
    className: '',
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -44],
});

const LeafletFallbackMap: React.FC<LeafletFallbackMapProps> = ({
    users,
    rides,
    resolveDriverCoordinates,
    driverFilter,
    resortCenter,
}) => {
    const { t } = useTranslation();
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<any>(null);
    const markersRef = useRef<any[]>([]);
    const resortMarkerRef = useRef<any>(null);

    // Init Leaflet map once
    useEffect(() => {
        let cancelled = false;

        const init = async () => {
            loadCSS(LEAFLET_CSS);
            await loadScript(LEAFLET_JS);
            if (cancelled || !containerRef.current || mapRef.current) return;

            const L = window.L;
            if (!L) return; // still not ready — should not happen after loadScript resolves
            const map = L.map(containerRef.current, {
                center: [resortCenter.lat, resortCenter.lng],
                zoom: 16,
                zoomControl: true,
            });

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© <a href="https://openstreetmap.org">OpenStreetMap</a>',
                maxZoom: 19,
            }).addTo(map);

            // Resort center marker
            const marker = L.marker([resortCenter.lat, resortCenter.lng], {
                icon: L.divIcon({
                    html: `
                        <div style="display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); margin-top: -5px;">
                            <div style="background:#1d4ed8; color:white; font-size:11px; font-weight:800;
                                padding:4px 8px; border-radius:6px; white-space:nowrap; border:2px solid white;
                                box-shadow:0 2px 6px rgba(0,0,0,0.3); margin-bottom: 4px;">
                                ${resortCenter.name}
                            </div>
                            <div style="width:12px; height:12px; background:#1d4ed8; border:2px solid white; 
                                border-radius:50%; box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>
                        </div>`,
                    className: '',
                    iconSize: [0, 0],
                    iconAnchor: [0, 0],
                }),
            }).addTo(map);
            resortMarkerRef.current = marker;

            mapRef.current = map;
        };

        init();
        return () => {
            cancelled = true;
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, []);

    // Update map center and resort marker when resortCenter changes
    useEffect(() => {
        if (mapRef.current && window.L) {
            mapRef.current.setView([resortCenter.lat, resortCenter.lng]);
            if (resortMarkerRef.current) {
                resortMarkerRef.current.setLatLng([resortCenter.lat, resortCenter.lng]);
                resortMarkerRef.current.setIcon(window.L.divIcon({
                    html: `
                        <div style="display: flex; flex-direction: column; align-items: center; transform: translate(-50%, -100%); margin-top: -5px;">
                            <div style="background:#1d4ed8; color:white; font-size:11px; font-weight:800;
                                padding:4px 8px; border-radius:6px; white-space:nowrap; border:2px solid white;
                                box-shadow:0 2px 6px rgba(0,0,0,0.3); margin-bottom: 4px;">
                                ${resortCenter.name}
                            </div>
                            <div style="width:12px; height:12px; background:#1d4ed8; border:2px solid white; 
                                border-radius:50%; box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>
                        </div>`,
                    className: '',
                    iconSize: [0, 0],
                    iconAnchor: [0, 0],
                }));
            }
        }
    }, [resortCenter]);

    // Update driver markers whenever data changes
    useEffect(() => {
        const L = window.L;
        if (!mapRef.current || !L) return;
        const map = mapRef.current;

        // Clear old markers
        markersRef.current.forEach(m => m.remove());
        markersRef.current = [];

        const driverUsers = users.filter(u => u.role === 'DRIVER');
        const activeRides = rides.filter(r =>
            r.status === BuggyStatus.ASSIGNED ||
            r.status === BuggyStatus.ARRIVING ||
            r.status === BuggyStatus.ON_TRIP
        );

        const filteredDrivers = driverUsers.filter(driver => {
            const driverIdStr = driver.id ? String(driver.id) : '';
            const hasActiveRide = activeRides.some(r => String(r.driverId ?? '') === driverIdStr);
            const isOnline = driver.updatedAt && Date.now() - driver.updatedAt < 30000;
            if (!isOnline && !hasActiveRide) return false;
            if (driverFilter === 'AVAILABLE') return !hasActiveRide;
            if (driverFilter === 'BUSY') return hasActiveRide;
            return true;
        });

        const bounds: [number, number][] = [];

        filteredDrivers.forEach(driver => {
            const coords = resolveDriverCoordinates(driver);
            const driverIdStr = driver.id ? String(driver.id) : '';
            const activeRide = activeRides.find(r => String(r.driverId ?? '') === driverIdStr);
            const isBusy = !!activeRide;
            const color = isBusy ? '#f97316' : '#10b981';

            const marker = L.marker([coords.lat, coords.lng], {
                icon: makeBuggyIcon(color, L),
            });

            const name = driver.lastName || driver.name || t('driver_label');
            let popupHtml = isBusy && activeRide
                ? `<div style="font-size:12px;min-width:160px">
                    <strong style="color:#d97706">${name}</strong>
                    <span style="background:#fed7aa;color:#92400e;font-size:10px;padding:1px 5px;
                        border-radius:99px;margin-left:4px">${t('rp_on_trip')}</span><br/>
                    <span style="color:#6b7280">${t('room')} ${activeRide.roomNumber}</span><br/>
                    <span style="font-size:11px">${activeRide.pickup} → ${activeRide.destination}</span>
                   </div>`
                : `<div style="font-size:12px;min-width:140px">
                    <strong style="color:#059669">${name}</strong>
                    <span style="background:#d1fae5;color:#065f46;font-size:10px;padding:1px 5px;
                        border-radius:99px;margin-left:4px">${t('rp_available')}</span><br/>
                    ${driver.currentLat !== undefined && driver.currentLng !== undefined
                        ? `<span style="color:#9ca3af;font-size:10px">
                            GPS: ${driver.currentLat.toFixed(5)}, ${driver.currentLng.toFixed(5)}
                          </span>`
                        : `<span style="color:#9ca3af;font-size:10px">${t('gps_status_denied')}</span>`}
                   </div>`;

            marker.bindPopup(popupHtml, { maxWidth: 220 });

            // Tooltip (driver name label, always visible)
            marker.bindTooltip(name, {
                permanent: true,
                direction: 'top',
                offset: [0, -44],
                className: 'leaflet-driver-label',
            });

            marker.addTo(map);
            markersRef.current.push(marker);
            bounds.push([coords.lat, coords.lng]);
        });

        if (bounds.length > 1) {
            map.fitBounds(bounds, { padding: [40, 40], maxZoom: 18 });
        } else if (bounds.length === 1) {
            map.setView(bounds[0], 17);
        }
    }, [users, rides, driverFilter, resolveDriverCoordinates]);

    return (
        <>
            <style>{`
                .leaflet-driver-label {
                    background: white;
                    border: 1px solid #d1d5db;
                    border-radius: 4px;
                    padding: 1px 5px;
                    font-size: 11px;
                    font-weight: 700;
                    color: #374151;
                    box-shadow: 0 1px 3px rgba(0,0,0,.2);
                    white-space: nowrap;
                }
                .leaflet-driver-label::before { display: none; }
            `}</style>
            <div ref={containerRef} className="absolute inset-0 w-full h-full" />
        </>
    );
};

export default LeafletFallbackMap;
