// Migrated from components/BuggyBooking/ActiveRideView.tsx — now ≤60 lines via splits.
// CarOnRoute + ProgressBar → RideProgressBar.tsx | pickup/destination → RouteDetails.tsx
import React from 'react';
import { Users, Link2, FileText, XCircle } from 'lucide-react';
import { BuggyStatus, RideRequest } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { MergedTripDetails } from './MergedTripDetails';
import { RouteDetails } from './RouteDetails';
import { CarOnRoute, ProgressBar } from './RideProgressBar';

const MAX_WAIT_TIME = 10 * 60;
const MAX_ARRIVING_WAIT_TIME = 15 * 60;
const ARRIVING_WARNING_TIME = 5 * 60;

interface ActiveRideViewProps {
  activeRide: RideRequest; roomNumber?: string; accentColor: string;
  showCarOnRoute: boolean; getCarPosition: () => number;
  showProgressBar: boolean; getProgressPercent: () => number;
  sharedRidesInfo: { totalGuests: number; sharedCount: number } | null;
  canCancel: boolean; onCancel: () => void;
  elapsedTime: number; arrivingElapsedTime: number;
  isError: boolean; isWarning: boolean;
}

export const ActiveRideView: React.FC<ActiveRideViewProps> = (props) => {
  const { t } = useTranslation();
  const { activeRide, roomNumber, accentColor, showCarOnRoute, getCarPosition, showProgressBar, getProgressPercent, sharedRidesInfo, canCancel, onCancel, elapsedTime, arrivingElapsedTime, isError, isWarning } = props;
  const myRoom = roomNumber || activeRide.roomNumber?.split('+')[0] || '';

  const cancelReason = activeRide.status === BuggyStatus.SEARCHING && elapsedTime >= MAX_WAIT_TIME
    ? t('cancel_over_10_min')
    : (activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING) && arrivingElapsedTime >= MAX_ARRIVING_WAIT_TIME
      ? t('cancel_driver_delayed')
      : (activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING) && arrivingElapsedTime >= ARRIVING_WARNING_TIME
        ? t('cancel_over_5_min')
        : null;

  return (
    <div className="px-1 py-1 space-y-2">
      {/* Route + info block */}
      <div
        className="rounded-xl overflow-hidden"
        style={{ background: 'rgba(250,245,236,0.8)', border: '1px solid rgba(196,138,58,0.15)' }}
      >
        {showCarOnRoute && <CarOnRoute accentColor={accentColor} position={getCarPosition()} />}
        {showProgressBar && <ProgressBar accentColor={accentColor} percent={getProgressPercent()} />}
        {activeRide.isMerged && activeRide.segments?.length
          ? <MergedTripDetails activeRide={activeRide} roomNumber={roomNumber} accentColor={accentColor} />
          : <RouteDetails pickup={activeRide.pickup} destination={activeRide.destination} accentColor={accentColor} />}

        {/* Guests + shared info */}
        <div
          className="px-3 py-2 flex items-center justify-between gap-2 flex-wrap"
          style={{ borderTop: '1px solid rgba(196,138,58,0.12)' }}
        >
          <div className="flex items-center gap-1.5 text-xs" style={{ color: '#7a6a54' }}>
            <Users className="w-3.5 h-3.5 flex-shrink-0" style={{ color: '#c48a3a' }} />
            <span className="font-medium">{activeRide.guestCount || 1} {activeRide.guestCount === 1 ? t('guest') : t('guests')}</span>
          </div>
          {activeRide.isMerged ? (
            <div
              className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg"
              style={{ background: `${accentColor}12`, color: accentColor }}
            >
              <Link2 className="w-3 h-3 flex-shrink-0" />
              <span className="font-medium leading-snug">{(() => { const others = activeRide.segments?.flatMap((s) => s.onBoard).map((g) => g.roomNumber).filter((rn) => rn !== myRoom).filter((rn, i, a) => a.indexOf(rn) === i); return others?.length ? t('shared_ride_with_room').replace('{rooms}', others.map((r) => `#${r}`).join(', ')) : t('shared_ride_total').replace('{count}', String(activeRide.guestCount || 1)); })()}</span>
            </div>
          ) : sharedRidesInfo?.sharedCount ? (
            <div
              className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg"
              style={{ background: `${accentColor}12`, color: accentColor }}
            >
              <Link2 className="w-3 h-3 flex-shrink-0" />
              <span className="font-medium">{t('shared_ride_total').replace('{count}', String(sharedRidesInfo.totalGuests))}</span>
            </div>
          ) : null}
        </div>

        {/* Notes */}
        {activeRide.notes?.trim() && (
          <div
            className="mx-2.5 mb-2.5 flex items-start gap-2 px-2.5 py-2 rounded-xl"
            style={{ background: 'rgba(196,138,58,0.07)', border: '1px solid rgba(196,138,58,0.2)' }}
          >
            <FileText className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" style={{ color: '#c48a3a' }} />
            <span className="text-xs flex-1" style={{ color: '#4a3f30' }}>{activeRide.notes}</span>
          </div>
        )}
      </div>

      {/* Cancel button */}
      {canCancel && (
        <div className="pt-0.5">
          <button
            onClick={onCancel}
            className="w-full py-3 px-3 min-h-[48px] font-bold rounded-2xl flex flex-row items-center justify-center gap-2 text-sm touch-manipulation transition-all active:scale-[0.98]"
            style={{
              background: isError
                ? 'linear-gradient(135deg, #c1392b, #a02e22)'
                : isWarning
                  ? 'linear-gradient(135deg, #c07a28, #9e6420)'
                  : 'transparent',
              color: isError || isWarning ? '#fff' : '#c1392b',
              border: isError || isWarning ? 'none' : '1.5px solid rgba(193,57,43,0.3)',
              boxShadow: isError
                ? '0 3px 14px rgba(193,57,43,0.3)'
                : isWarning
                  ? '0 3px 14px rgba(192,122,40,0.3)'
                  : 'none',
            }}
          >
            <XCircle className="w-4 h-4 flex-shrink-0" />
            <span className="text-center leading-snug" style={{ wordBreak: 'break-word' }}>
              {cancelReason ? `${t('cancel_request')} · ${cancelReason}` : t('cancel_request')}
            </span>
          </button>
        </div>
      )}
    </div>
  );
};
