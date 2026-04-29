import React, { useEffect, useRef, useState } from 'react';
import { Location } from '../../../../../types';
import { getLocalizedField } from '../../../../../utils/i18nUtils';

interface LocationMapProps {
    locations: Location[];
    onEdit: (loc: Location) => void;
}

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

function loadScript(src: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const existing = document.querySelector(`script[src="${src}"]`);
        if (existing) {
            let attempts = 0;
            const wait = () => {
                if (window.L) { resolve(); return; }
                if (++attempts >= 200) { reject(new Error('Leaflet load timeout')); return; }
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

const TYPE_COLORS: Record<string, string> = {
    VILLA: '#8b5cf6',
    FACILITY: '#3b82f6',
    RESTAURANT: '#f59e0b',
};

const makeLocationIcon = (color: string, L: any) => L.divIcon({
    html: `
        <svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40">
            <path fill="${color}" stroke="white" stroke-width="2"
                d="M16,1 C23.7,1 30,7.3 30,15 C30,24 16,39 16,39 C16,39 2,24 2,15 C2,7.3 8.3,1 16,1 Z"/>
            <circle cx="16" cy="15" r="6" fill="white"/>
        </svg>`,
    className: '',
    iconSize: [32, 40],
    iconAnchor: [16, 40],
    popupAnchor: [0, -40],
});

export const LocationMap: React.FC<LocationMapProps> = ({ locations, onEdit }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const mapRef = useRef<any>(null);
    const markersRef = useRef<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Init map
    useEffect(() => {
        let cancelled = false;

        const init = async () => {
            loadCSS(LEAFLET_CSS);
            await loadScript(LEAFLET_JS);
            if (cancelled || !containerRef.current || mapRef.current) return;

            const L = window.L;
            if (!L) return;

            const map = L.map(containerRef.current, {
                center: [16.04, 108.248],
                zoom: 17,
                zoomControl: true,
            });

            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>',
                maxZoom: 20,
            }).addTo(map);

            mapRef.current = map;
            setIsLoading(false);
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

    // Update markers when locations change
    useEffect(() => {
        const L = window.L;
        if (!mapRef.current || !L) return;
        const map = mapRef.current;

        // Clear old markers
        markersRef.current.forEach(m => m.remove());
        markersRef.current = [];

        const bounds: [number, number][] = [];

        locations.forEach(loc => {
            if (!loc.lat || !loc.lng) return;

            const color = TYPE_COLORS[loc.type || ''] || '#6b7280';
            const name = getLocalizedField(loc.name, 'en');

            const marker = L.marker([loc.lat, loc.lng], {
                icon: makeLocationIcon(color, L),
            });

            const typeBadge = loc.type === 'VILLA'
                ? '<span style="background:#ede9fe;color:#6d28d9;font-size:10px;padding:1px 6px;border-radius:99px;font-weight:600">Villa</span>'
                : loc.type === 'FACILITY'
                ? '<span style="background:#dbeafe;color:#1d4ed8;font-size:10px;padding:1px 6px;border-radius:99px;font-weight:600">Public Area</span>'
                : '<span style="background:#fef3c7;color:#92400e;font-size:10px;padding:1px 6px;border-radius:99px;font-weight:600">Restaurant</span>';

            const popupHtml = `
                <div style="font-size:12px;min-width:180px;line-height:1.6">
                    <strong style="font-size:13px">${name}</strong> ${typeBadge}<br/>
                    <span style="color:#6b7280;font-size:11px;font-family:monospace">
                        ${loc.lat.toFixed(6)}, ${loc.lng.toFixed(6)}
                    </span><br/>
                    <button onclick="window.__editLocation__('${loc.id}')"
                        style="margin-top:4px;background:#059669;color:white;border:none;padding:4px 12px;
                        border-radius:6px;font-size:11px;font-weight:600;cursor:pointer">
                        Edit
                    </button>
                </div>`;

            marker.bindPopup(popupHtml, { maxWidth: 250 });

            marker.bindTooltip(name, {
                permanent: false,
                direction: 'top',
                offset: [0, -40],
                className: 'leaflet-location-label',
            });

            marker.addTo(map);
            markersRef.current.push(marker);
            bounds.push([loc.lat, loc.lng]);
        });

        if (bounds.length > 1) {
            map.fitBounds(bounds, { padding: [50, 50], maxZoom: 18 });
        } else if (bounds.length === 1) {
            map.setView(bounds[0], 17);
        }
    }, [locations]);

    // Register global edit callback
    useEffect(() => {
        (window as any).__editLocation__ = (id: string) => {
            const loc = locations.find(l => l.id === id);
            if (loc) onEdit(loc);
        };
        return () => { delete (window as any).__editLocation__; };
    }, [locations, onEdit]);

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="relative" style={{ height: '500px' }}>
                {isLoading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-gray-50 z-10">
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                            <span className="text-sm text-gray-500">Loading map...</span>
                        </div>
                    </div>
                )}
                <div ref={containerRef} className="absolute inset-0 w-full h-full" />
            </div>
            <style>{`
                .leaflet-location-label {
                    background: white;
                    border: 1px solid #d1d5db;
                    border-radius: 6px;
                    padding: 2px 8px;
                    font-size: 11px;
                    font-weight: 600;
                    color: #374151;
                    box-shadow: 0 2px 4px rgba(0,0,0,.15);
                    white-space: nowrap;
                }
                .leaflet-location-label::before { display: none; }
            `}</style>
            {/* Legend */}
            <div className="px-4 py-3 border-t border-gray-100 flex items-center gap-4 text-xs text-gray-600">
                <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-purple-500 inline-block" />
                    <span>Villa</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
                    <span>Public Area</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
                    <span>Restaurant</span>
                </div>
                <span className="ml-auto text-gray-400">{locations.length} locations</span>
            </div>
        </div>
    );
};
