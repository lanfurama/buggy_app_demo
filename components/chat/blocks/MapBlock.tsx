import React from 'react';
import { MapPin, ExternalLink, Navigation } from 'lucide-react';

export const MapBlock: React.FC<{ markers?: any[]; title?: string; address?: string }> = ({ markers, title, address }) => {
  const apiKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_KEY || '';
  const center = markers?.[0];

  let embedSrc: string | null = null;
  let mapsLink: string | null = null;

  if (center?.lat && center?.lng) {
    const { lat, lng } = center;
    if (apiKey) {
      embedSrc = `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${lat},${lng}&zoom=16`;
    } else {
      // OpenStreetMap — no API key required
      const d = 0.004;
      embedSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d},${lat - d},${lng + d},${lat + d}&layer=mapnik&marker=${lat},${lng}`;
    }
    mapsLink = `https://www.google.com/maps?q=${lat},${lng}`;
  } else if (address) {
    if (apiKey) {
      embedSrc = `https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${encodeURIComponent(address)}&zoom=16`;
    }
    mapsLink = `https://www.google.com/maps/search/${encodeURIComponent(address)}`;
  }

  if (!embedSrc && !mapsLink) return null;

  return (
    <div className="space-y-1.5">
      {title && <p className="text-[11px] font-black text-emerald-700 uppercase tracking-wider">{title}</p>}

      {embedSrc ? (
        <div className="relative rounded-xl overflow-hidden border border-gray-200 shadow-sm">
          <iframe
            src={embedSrc}
            className="w-full"
            style={{ height: 200, border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title={title || 'Map'}
          />
          {mapsLink && (
            <a
              href={mapsLink}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute bottom-2 right-2 flex items-center gap-1 bg-white text-[10px] font-bold text-blue-600 px-2 py-1 rounded-md shadow border border-gray-200 hover:bg-blue-50 transition-colors"
            >
              <ExternalLink size={10} />
              Open Maps
            </a>
          )}
        </div>
      ) : mapsLink ? (
        /* Fallback when no embed is possible (address without API key) */
        <a
          href={mapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2.5 bg-emerald-50 rounded-xl px-3 py-2.5 border border-emerald-100 hover:bg-emerald-100 transition-colors"
        >
          <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center flex-shrink-0">
            <Navigation size={15} className="text-emerald-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12px] font-extrabold text-emerald-800 truncate">{title || 'View Location'}</p>
            {address && <p className="text-[10px] text-gray-500 truncate">{address}</p>}
          </div>
          <ExternalLink size={12} className="text-gray-400 flex-shrink-0" />
        </a>
      ) : null}

      {markers && markers.length > 0 && (
        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
          {markers.map((m, i) => (
            <div key={i} className="flex items-center gap-1">
              <MapPin size={10} className="text-red-500 flex-shrink-0" />
              <span className="text-[10px] font-bold text-gray-600">{m.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
