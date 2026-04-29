// Migrated from components/BuggyBooking/RideMapOverlay.tsx
import React, { lazy, Suspense, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { RideRequest } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';

const GuestTrackingMap = lazy(() => import('../../../GuestTrackingMap'));

interface RideMapOverlayProps {
  activeRide: RideRequest;
  driverLocation?: { lat: number; lng: number } | null;
  pickupCoords?: { lat: number; lng: number } | null;
  guestPosition?: { lat: number; lng: number } | null;
  driverName?: string;
  accentColor: string;
  accentBg: string;
  accentBorder: string;
}

export const RideMapOverlay: React.FC<RideMapOverlayProps> = ({
  activeRide, driverLocation, pickupCoords, guestPosition, driverName, accentColor, accentBg, accentBorder,
}) => {
  const { t } = useTranslation();
  const [mapVisible, setMapVisible] = useState(true);
  if (!driverLocation || !pickupCoords) return null;

  return (
    <div style={{ borderTop: `1px solid ${accentBorder}` }}>
      <button onClick={() => setMapVisible((v) => !v)} className="w-full flex flex-col gap-1 px-2.5 py-2 touch-manipulation min-h-[44px]" style={{ background: accentBg, borderBottom: mapVisible ? `1px solid ${accentBorder}` : 'none' }}>
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: accentColor }} />
              <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: accentColor }} />
            </span>
            <span className="text-xs font-bold" style={{ color: accentColor }}>{t('live_tracking') || 'Live Tracking'}</span>
          </div>
          {mapVisible ? <ChevronUp className="w-4 h-4 flex-shrink-0" style={{ color: accentColor }} /> : <ChevronDown className="w-4 h-4 flex-shrink-0" style={{ color: accentColor }} />}
        </div>
        <div className="flex items-center gap-2.5 pl-4">
          <span className="flex items-center gap-1 text-[10px] text-gray-500"><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f97316', display: 'inline-block', flexShrink: 0 }} />{t('driver') || 'Driver'}</span>
          <span className="flex items-center gap-1 text-[10px] text-gray-500"><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#059669', display: 'inline-block', flexShrink: 0 }} />{t('pickup_point') || 'Pickup'}</span>
          {guestPosition && <span className="flex items-center gap-1 text-[10px] text-gray-500"><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6', display: 'inline-block', flexShrink: 0 }} />{t('you') || 'You'}</span>}
        </div>
      </button>
      {mapVisible && (
        <div style={{ height: 'clamp(160px, 40vh, 260px)', position: 'relative', overflow: 'hidden' }}>
          <Suspense fallback={<div className="absolute inset-0 flex items-center justify-center bg-gray-50"><div className="flex flex-col items-center gap-2"><div className="w-6 h-6 rounded-full border-2 animate-spin" style={{ borderColor: `${accentColor}40`, borderTopColor: accentColor }} /><span className="text-xs text-gray-400">Loading map…</span></div></div>}>
            <GuestTrackingMap driverLat={driverLocation.lat} driverLng={driverLocation.lng} pickupLat={pickupCoords.lat} pickupLng={pickupCoords.lng} pickupName={activeRide.pickup} driverLabel={driverName || t('driver') || 'Driver'} guestLat={guestPosition?.lat} guestLng={guestPosition?.lng} guestLabel={t('you') || 'You'} />
          </Suspense>
        </div>
      )}
    </div>
  );
};
