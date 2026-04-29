// Migrated from components/BuggyBooking/RideStatusCard.tsx
import React from 'react';
import { BuggyStatus, RideRequest } from '../types';
import { useTranslation } from '../../../../contexts/LanguageContext';
import { RideStatusHeader } from './RideStatusHeader';
import { RideMapOverlay } from './RideMapOverlay';
import { RideDriverInfo } from './RideDriverInfo';
import { RideTimers } from './RideTimers';
import { ActiveRideView } from './ActiveRideView';
import { getMergedGuestDropLocation } from '../../../../utils/mergedRideProgress';
import { displayDestination } from '../../../../utils/destinationDisplay';

const MAX_WAIT_TIME = 10 * 60;
const MAX_ARRIVING_WAIT_TIME = 15 * 60;
const ARRIVING_WARNING_TIME = 5 * 60;

interface RideStatusCardProps {
  activeRide: RideRequest; elapsedTime: number; arrivingElapsedTime: number;
  sharedRidesInfo: { totalGuests: number; sharedCount: number } | null;
  canCancel: boolean; onCancel: () => void; driverName?: string; roomNumber?: string;
  onChatToggle?: (isOpen: boolean) => void; isChatOpen?: boolean;
  driverLocation?: { lat: number; lng: number } | null;
  pickupCoords?: { lat: number; lng: number } | null;
  guestPosition?: { lat: number; lng: number } | null;
  /** True when this guest has been dropped off in a still-ongoing merged trip.
   *  Backend keeps status=ARRIVING the whole merge, so the header/pill must
   *  lean on this flag to show "arrived" instead of "driver arriving". */
  droppedOffFromMerge?: boolean;
}

export const RideStatusCard: React.FC<RideStatusCardProps> = ({
  activeRide, elapsedTime, arrivingElapsedTime, sharedRidesInfo, canCancel, onCancel,
  driverName, roomNumber, onChatToggle, isChatOpen = false, driverLocation, pickupCoords, guestPosition,
  droppedOffFromMerge = false,
}) => {
  const { t } = useTranslation();
  // Suppress delayed/over-time warnings once this guest has exited the buggy
  // in a merged trip — they're no longer waiting on the driver.
  const isWarning = !droppedOffFromMerge && (activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING) && arrivingElapsedTime >= ARRIVING_WARNING_TIME;
  const isError = !droppedOffFromMerge && ((activeRide.status === BuggyStatus.SEARCHING && elapsedTime >= MAX_WAIT_TIME) || ((activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING) && arrivingElapsedTime >= MAX_ARRIVING_WAIT_TIME));
  const isPrimary = activeRide.status === BuggyStatus.ASSIGNED || activeRide.status === BuggyStatus.ARRIVING || activeRide.status === BuggyStatus.ON_TRIP;
  const isSearching = activeRide.status === BuggyStatus.SEARCHING;
  const isCompleted = activeRide.status === BuggyStatus.COMPLETED;
  // Treat mid-merge dropoff the same as an ordinary completion for all
  // downstream rendering: accents, labels, progress bar visibility, etc.
  const showAsCompleted = isCompleted || droppedOffFromMerge;
  // For merged trips, activeRide.destination is the final stop of the whole
  // multi-guest route — not necessarily THIS guest's drop. Resolve from
  // segments so the "arrived at …" subtitle names the right place.
  const guestDropLocation = droppedOffFromMerge
    ? (getMergedGuestDropLocation(activeRide, roomNumber) ?? activeRide.destination)
    : activeRide.destination;
  // Only show the orange "arriving" accent while the guest is actually still
  // waiting on the driver — not after their own dropoff in a merge.
  const isArrivingAccent = activeRide.status === BuggyStatus.ARRIVING && !droppedOffFromMerge;

  // Semantic accent colors — keep green/teal for success, gold for arriving, red for error
  const accentColor = isError ? '#c1392b' : isWarning ? '#c07a28' : isArrivingAccent ? '#c48a3a' : (showAsCompleted || isPrimary) ? '#0d7f6e' : '#6b7280';
  const accentBg = isError ? 'rgba(193,57,43,0.08)' : isWarning ? 'rgba(192,122,40,0.08)' : isArrivingAccent ? 'rgba(196,138,58,0.1)' : (showAsCompleted || isPrimary) ? 'rgba(13,127,110,0.08)' : 'rgba(107,114,128,0.07)';
  const accentBorder = isError ? 'rgba(193,57,43,0.22)' : isWarning ? 'rgba(192,122,40,0.22)' : isArrivingAccent ? 'rgba(196,138,58,0.28)' : (showAsCompleted || isPrimary) ? 'rgba(13,127,110,0.2)' : 'rgba(107,114,128,0.15)';

  const statusLabel = showAsCompleted ? t('arrived') : activeRide.status === BuggyStatus.ON_TRIP ? t('en_route') : activeRide.status === BuggyStatus.ARRIVING ? t('driver_arriving') : activeRide.status === BuggyStatus.ASSIGNED ? t('driver_assigned') : t('finding_driver');
  const statusSubtitle = showAsCompleted ? `${t('status_arrived_at')} ${displayDestination(guestDropLocation, t)}` : activeRide.status === BuggyStatus.ON_TRIP ? `${t('status_on_the_way_to')} ${displayDestination(activeRide.destination, t)}` : (activeRide.status === BuggyStatus.ARRIVING || activeRide.status === BuggyStatus.ASSIGNED) ? (isError ? t('status_driver_delayed') : isWarning ? t('status_driver_arriving_wait') : `${t('driver_label')} ${activeRide.status === BuggyStatus.ARRIVING ? t('status_driver_arriving') : t('status_driver_on_the_way')}${activeRide.eta ? ` · ${activeRide.eta} ${t('eta_min').toLowerCase()}` : ''}`) : t('status_searching');

  const eta = activeRide.eta || 5;
  const getProgressPercent = () => {
    if (isPrimary && !showAsCompleted && activeRide.status !== BuggyStatus.ON_TRIP) return Math.min(100, Math.max(15, 100 - (arrivingElapsedTime / Math.max(1, eta * 60)) * 85));
    if (activeRide.status === BuggyStatus.ON_TRIP && activeRide.pickedUpAt) return Math.min(100, Math.max(10, (Math.floor((Date.now() - activeRide.pickedUpAt) / 1000) / Math.max(1, eta * 60)) * 100));
    return 0;
  };
  const getCarPosition = () => {
    if (isPrimary && !showAsCompleted && activeRide.status !== BuggyStatus.ON_TRIP) return Math.min(95, Math.max(5, 5 + (arrivingElapsedTime / Math.max(1, eta * 60)) * 90));
    if (activeRide.status === BuggyStatus.ON_TRIP && activeRide.pickedUpAt) return Math.min(95, Math.max(5, 5 + (Math.floor((Date.now() - activeRide.pickedUpAt) / 1000) / Math.max(1, eta * 60)) * 90));
    return 5;
  };

  return (
    <div
      className="mb-2 rounded-2xl overflow-hidden"
      style={{
        background: '#fffcf5',
        border: isError ? '1.5px solid rgba(193,57,43,0.38)' : '1px solid rgba(196,138,58,0.2)',
        boxShadow: isError
          ? '0 4px 24px -4px rgba(193,57,43,0.2), 0 1px 4px rgba(0,0,0,0.04)'
          : '0 4px 24px -4px rgba(196,138,58,0.16), 0 1px 4px rgba(0,0,0,0.04)',
        marginBottom: 'max(0.5rem, env(safe-area-inset-bottom))',
      }}
    >
      <RideStatusHeader activeRide={activeRide} statusLabel={statusLabel} statusSubtitle={statusSubtitle} accentBg={accentBg} accentBorder={accentBorder} accentColor={accentColor} isCompleted={showAsCompleted} isSearching={isSearching} isPrimary={isPrimary && !showAsCompleted} renderTimers={<RideTimers activeRide={activeRide} accentBg={accentBg} accentBorder={accentBorder} accentColor={accentColor} />} />
      <RideMapOverlay activeRide={activeRide} driverLocation={driverLocation} pickupCoords={pickupCoords} guestPosition={guestPosition} driverName={driverName} accentColor={accentColor} accentBg={accentBg} accentBorder={accentBorder} />
      <div className="px-2 py-1.5 space-y-2">
        <RideDriverInfo activeRide={activeRide} driverName={driverName} isChatOpen={isChatOpen} onChatToggle={() => onChatToggle?.(!isChatOpen)} />
        <ActiveRideView activeRide={activeRide} roomNumber={roomNumber} accentColor={accentColor} showCarOnRoute={isPrimary && !showAsCompleted} getCarPosition={getCarPosition} showProgressBar={isPrimary && !showAsCompleted} getProgressPercent={getProgressPercent} sharedRidesInfo={sharedRidesInfo} canCancel={canCancel} onCancel={onCancel} elapsedTime={elapsedTime} arrivingElapsedTime={arrivingElapsedTime} isError={isError} isWarning={isWarning} />
      </div>
    </div>
  );
};
