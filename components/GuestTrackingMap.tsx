import React, { useEffect, useRef } from 'react';

export interface GuestTrackingMapProps {
  driverLat: number;
  driverLng: number;
  pickupLat: number;
  pickupLng: number;
  pickupName: string;
  driverLabel?: string;
  /** Guest's real-time GPS position (optional) */
  guestLat?: number;
  guestLng?: number;
  guestLabel?: string;
}

declare global {
  interface Window { L: any; }
}

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS  = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      const wait = () => { if (window.L) { resolve(); return; } setTimeout(wait, 50); };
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

// Orange car — driver
const makeDriverIcon = (L: any) => L.divIcon({
  html: `
    <div style="background:#f97316;border:2.5px solid white;border-radius:8px;
      padding:5px;box-shadow:0 2px 10px rgba(249,115,22,.55);
      display:flex;align-items:center;justify-content:center;">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="white">
        <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16
          10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4
          2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2a2 2 0 0 0 4 0h3a2 2 0 0 0
          4 0h3zm-3-6l1.3 2.5c.1.2.1.5.1.8v.7H6v-.7c0-.3 0-.6.2-.8L7.5 11h8.5z"/>
      </svg>
    </div>`,
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14],
});

// Green dot — pickup point
const makePickupIcon = (L: any) => L.divIcon({
  html: `<div style="width:16px;height:16px;background:#059669;border:3px solid white;
    border-radius:50%;box-shadow:0 2px 8px rgba(5,150,105,.5);"></div>`,
  className: '',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
  popupAnchor: [0, -10],
});

// Blue person — guest's real-time location
const makeGuestIcon = (L: any) => L.divIcon({
  html: `
    <div style="background:#3b82f6;border:2.5px solid white;border-radius:50%;
      width:30px;height:30px;display:flex;align-items:center;justify-content:center;
      box-shadow:0 2px 10px rgba(59,130,246,.55);">
      <svg viewBox="0 0 24 24" width="15" height="15" fill="white">
        <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.33
          0-10 1.67-10 5v1h20v-1c0-3.33-6.67-5-10-5z"/>
      </svg>
    </div>`,
  className: '',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
  popupAnchor: [0, -15],
});

const GuestTrackingMap: React.FC<GuestTrackingMapProps> = ({
  driverLat,
  driverLng,
  pickupLat,
  pickupLng,
  pickupName,
  driverLabel = 'Driver',
  guestLat,
  guestLng,
  guestLabel = 'You',
}) => {
  const containerRef    = useRef<HTMLDivElement>(null);
  const mapRef          = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const pickupMarkerRef = useRef<any>(null);
  const guestMarkerRef  = useRef<any>(null);
  const routeLineRef    = useRef<any>(null);
  const initializedRef  = useRef(false);

  const hasGuestGPS = guestLat !== undefined && guestLng !== undefined;

  // Initialize map once
  useEffect(() => {
    let cancelled = false;

    const init = async () => {
      loadCSS(LEAFLET_CSS);
      await loadScript(LEAFLET_JS);
      if (cancelled || !containerRef.current || initializedRef.current) return;

      const L = window.L;
      if (!L) return;
      initializedRef.current = true;

      const map = L.map(containerRef.current, {
        center: [pickupLat, pickupLng],
        zoom: 17,
        zoomControl: false,
        scrollWheelZoom: true,
        attributionControl: false,
      });

      // Add zoom control to bottom-right
      L.control.zoom({ position: 'bottomright' }).addTo(map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);

      // Dashed line: driver → pickup
      routeLineRef.current = L.polyline(
        [[driverLat, driverLng], [pickupLat, pickupLng]],
        { color: '#f97316', weight: 2.5, dashArray: '6 5', opacity: 0.75 }
      ).addTo(map);

      // Pickup marker
      pickupMarkerRef.current = L.marker([pickupLat, pickupLng], { icon: makePickupIcon(L) })
        .bindTooltip(pickupName || 'Pickup', {
          permanent: true, direction: 'top', offset: [0, -12], className: 'gtm-label',
        })
        .addTo(map);

      // Driver marker (on top of line)
      driverMarkerRef.current = L.marker([driverLat, driverLng], { icon: makeDriverIcon(L) })
        .bindTooltip(driverLabel, {
          permanent: true, direction: 'top', offset: [0, -18], className: 'gtm-label gtm-label--driver',
        })
        .addTo(map);

      // Guest marker (only if GPS available)
      if (guestLat !== undefined && guestLng !== undefined) {
        guestMarkerRef.current = L.marker([guestLat, guestLng], { icon: makeGuestIcon(L) })
          .bindTooltip(guestLabel, {
            permanent: true, direction: 'top', offset: [0, -20], className: 'gtm-label gtm-label--guest',
          })
          .addTo(map);
      }

      mapRef.current = map;
      fitAll(map, L, pickupLat, pickupLng, driverLat, driverLng, guestLat, guestLng);
    };

    init();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update driver position + route line
  useEffect(() => {
    const L = window.L;
    if (!mapRef.current || !L || !driverMarkerRef.current) return;

    driverMarkerRef.current.setLatLng([driverLat, driverLng]);

    if (routeLineRef.current) {
      routeLineRef.current.setLatLngs([[driverLat, driverLng], [pickupLat, pickupLng]]);
    }

    fitAll(mapRef.current, L, pickupLat, pickupLng, driverLat, driverLng, guestLat, guestLng);
  }, [driverLat, driverLng, pickupLat, pickupLng, guestLat, guestLng]);

  // Add / update / remove guest marker when GPS changes
  useEffect(() => {
    const L = window.L;
    if (!mapRef.current || !L) return;

    if (hasGuestGPS) {
      if (guestMarkerRef.current) {
        guestMarkerRef.current.setLatLng([guestLat, guestLng]);
      } else {
        guestMarkerRef.current = L.marker([guestLat, guestLng], { icon: makeGuestIcon(L) })
          .bindTooltip(guestLabel, {
            permanent: true, direction: 'top', offset: [0, -20], className: 'gtm-label gtm-label--guest',
          })
          .addTo(mapRef.current);
      }
    } else if (guestMarkerRef.current) {
      guestMarkerRef.current.remove();
      guestMarkerRef.current = null;
    }

    fitAll(mapRef.current, L, pickupLat, pickupLng, driverLat, driverLng, guestLat, guestLng);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasGuestGPS, guestLat, guestLng]);

  return (
    <>
      <style>{`
        .gtm-label {
          background: white; border: 1px solid #d1d5db; border-radius: 4px;
          padding: 2px 6px; font-size: 11px; font-weight: 700; color: #374151;
          box-shadow: 0 1px 4px rgba(0,0,0,.18); white-space: nowrap; pointer-events: none;
        }
        .gtm-label--driver { color: #ea580c; border-color: #fed7aa; }
        .gtm-label--guest  { color: #2563eb; border-color: #bfdbfe; }
        .gtm-label::before { display: none; }
        .leaflet-bottom.leaflet-right .leaflet-control-attribution { display: none; }
        .leaflet-control-zoom { border: none !important; box-shadow: 0 2px 8px rgba(0,0,0,.18) !important; border-radius: 8px !important; overflow: hidden; }
        .leaflet-control-zoom a { width: 32px !important; height: 32px !important; line-height: 32px !important; font-size: 16px !important; color: #374151 !important; background: white !important; }
        .leaflet-control-zoom a:hover { background: #f3f4f6 !important; }
      `}</style>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
    </>
  );
};

function fitAll(
  map: any, L: any,
  pickupLat: number, pickupLng: number,
  driverLat: number, driverLng: number,
  guestLat?: number, guestLng?: number,
) {
  const points: [number, number][] = [[pickupLat, pickupLng], [driverLat, driverLng]];
  if (guestLat !== undefined && guestLng !== undefined) points.push([guestLat, guestLng]);

  let maxDist = 0;
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++)
      maxDist = Math.max(maxDist, map.distance(points[i], points[j]));

  if (maxDist < 20) {
    map.setView([pickupLat, pickupLng], 18);
  } else {
    map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 17 });
  }
}

export default GuestTrackingMap;
