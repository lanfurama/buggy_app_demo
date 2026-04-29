// Extracted from ActiveRideView.tsx — pickup / destination labels section.
import React from 'react';
import { LocateFixed, MapPin } from 'lucide-react';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { displayDestination } from '../../../../utils/destinationDisplay';

interface RouteDetailsProps { pickup: string; destination: string; accentColor: string; }

export const RouteDetails: React.FC<RouteDetailsProps> = ({ pickup, destination, accentColor }) => {
  const { t } = useTranslation();
  const destLabel = displayDestination(destination, t);
  return (
  <div className="px-3 py-2.5 space-y-0">
    {/* Pickup row */}
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="flex flex-col items-center flex-shrink-0" style={{ width: '20px' }}>
        <div
          className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ background: `${accentColor}18`, border: `1.5px solid ${accentColor}55` }}
        >
          <LocateFixed className="w-2.5 h-2.5" style={{ color: accentColor }} />
        </div>
        {/* Connector line */}
        <div className="w-0.5 my-0.5 flex-1" style={{ height: '16px', background: `linear-gradient(to bottom, ${accentColor}44, ${accentColor}18)` }} />
      </div>
      <div
        className="flex-1 min-w-0 py-1.5 px-2.5 rounded-xl"
        style={{ background: 'rgba(255,255,255,0.75)', border: '1px solid rgba(196,138,58,0.12)' }}
      >
        <p style={{ fontSize: '10px', fontWeight: 600, color: '#a89a85', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '1px' }}>From</p>
        <span className="text-sm font-medium break-words" style={{ color: '#4a3f30' }}>{pickup}</span>
      </div>
    </div>

    {/* Destination row */}
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="flex flex-col items-center flex-shrink-0" style={{ width: '20px' }}>
        <div
          className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
          style={{ background: `${accentColor}28`, border: `2px solid ${accentColor}` }}
        >
          <MapPin className="w-2.5 h-2.5" style={{ color: accentColor }} />
        </div>
      </div>
      <div
        className="flex-1 min-w-0 py-1.5 px-2.5 rounded-xl"
        style={{ background: `${accentColor}0d`, border: `1px solid ${accentColor}30` }}
      >
        <p style={{ fontSize: '10px', fontWeight: 600, color: '#a89a85', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '1px' }}>To</p>
        <span className="text-sm font-bold break-words" style={{ color: '#1c1409' }}>{destLabel}</span>
      </div>
    </div>
  </div>
);
};
